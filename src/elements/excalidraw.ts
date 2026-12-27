import {
  DEFAULT_ELEMENT_PROPS,
  DEFAULT_FONT_FAMILY,
  DEFAULT_FONT_SIZE,
  DEFAULT_TEXT_ALIGN,
  DEFAULT_VERTICAL_ALIGN,
  FONT_FAMILY,
  getLineHeight,
} from "@excalidraw/common";
import { seedSequence } from "../config.ts";

export type FontFamilyValue = (typeof FONT_FAMILY)[keyof typeof FONT_FAMILY];

export type ElementPoint = [number, number];
export type FillStyle = "hachure" | "cross-hatch" | "solid" | "zigzag";
export type StrokeStyle = "solid" | "dashed" | "dotted";
export type Roundness = { type: 1 | 2 | 3; value?: number } | null;
export type Arrowhead =
  | "arrow"
  | "triangle"
  | "triangle_outline"
  | "diamond"
  | "diamond_outline"
  | "circle"
  | "circle_outline"
  | "bar";

export interface BoundElement {
  id: string;
  type: "arrow" | "text";
}

export interface ArrowBinding {
  elementId: string;
  mode: "orbit" | "inside";
  fixedPoint: [number, number];
}

export interface FixedSegment {
  start: ElementPoint;
  end: ElementPoint;
  index: number;
}

export interface ExcalidrawElementBase {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roughness: number;
  opacity: number;
  groupIds: string[];
  frameId: null;
  index: string;
  roundness: Roundness;
  seed: number;
  version: number;
  versionNonce: number;
  isDeleted: boolean;
  boundElements: BoundElement[] | null;
  updated: number;
  created: number;
  link: string | null;
  locked: boolean;
  customData?: Record<string, unknown>;
}

export interface ExcalidrawShapeElement extends ExcalidrawElementBase {
  type: "rectangle" | "ellipse" | "diamond";
  arc?: { start: number; sweep: number } | null;
}

export interface ExcalidrawLineElement extends ExcalidrawElementBase {
  type: "line";
  points: ElementPoint[];
  startBinding: null;
  endBinding: null;
  startArrowhead: null;
  endArrowhead: null;
  polygon: boolean;
}

export interface ExcalidrawArrowElement extends ExcalidrawElementBase {
  type: "arrow";
  points: ElementPoint[];
  startBinding: ArrowBinding | null;
  endBinding: ArrowBinding | null;
  startArrowhead: Arrowhead | null;
  endArrowhead: Arrowhead | null;
  elbowed: boolean;
  fixedSegments?: FixedSegment[];
  startIsSpecial?: boolean;
  endIsSpecial?: boolean;
}

export interface ExcalidrawTextElement extends ExcalidrawElementBase {
  type: "text";
  text: string;
  fontSize: number;
  baseFontSize: null;
  fontFamily: FontFamilyValue;
  textAlign: "left" | "center" | "right";
  verticalAlign: "top" | "middle" | "bottom";
  containerId: null;
  originalText: string;
  autoResize: boolean;
  lineHeight: number;
  labelPosition: null;
}

export type ExcalidrawElement =
  | ExcalidrawShapeElement
  | ExcalidrawLineElement
  | ExcalidrawArrowElement
  | ExcalidrawTextElement;

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const BASE_BINDING_GAP = 5;
const MIN_BINDABLE_SIZE = 1;
const FIXED_POINT_BOUND = 10;
const FIXED_POINT_EPSILON = 1e-4;

let fallbackIdCounter = 0;

export function createUniquePrefix(): string {
  if (typeof globalThis.crypto?.randomUUID === "function")
    return globalThis.crypto.randomUUID().slice(0, 8);
  return `${++fallbackIdCounter}-${Math.random().toString(36).slice(2, 10)}`;
}

function toBase62(value: number, width: number): string {
  let remaining = value;
  let result = "";
  for (let i = 0; i < width; i++) {
    result = BASE62[remaining % 62] + result;
    remaining = Math.floor(remaining / 62);
  }
  return result;
}

function fractionalIndex(position: number): string {
  let remaining = position;
  let width = 1;
  let capacity = 62;
  while (remaining >= capacity) {
    remaining -= capacity;
    width++;
    capacity *= 62;
  }
  return (
    String.fromCharCode("a".charCodeAt(0) + width - 1) +
    toBase62(remaining, width)
  );
}

function sizeFromPoints(points: readonly ElementPoint[]): {
  width: number;
  height: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [px, py] of points) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  return { width: maxX - minX, height: maxY - minY };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function normalizeFixedPoint(x: number, y: number): [number, number] {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return [0.5001, 0.5001];
  const clampedX = clamp(x, -FIXED_POINT_BOUND, FIXED_POINT_BOUND);
  const clampedY = clamp(y, -FIXED_POINT_BOUND, FIXED_POINT_BOUND);
  return [
    Math.abs(clampedX - 0.5) < FIXED_POINT_EPSILON ? 0.5001 : clampedX,
    Math.abs(clampedY - 0.5) < FIXED_POINT_EPSILON ? 0.5001 : clampedY,
  ];
}

function computeBinding(
  arrow: ExcalidrawArrowElement,
  target: ExcalidrawShapeElement,
  end: "start" | "end",
): ArrowBinding {
  if (target.width < MIN_BINDABLE_SIZE || target.height < MIN_BINDABLE_SIZE) {
    return {
      elementId: target.id,
      mode: "orbit",
      fixedPoint: [0.5001, 0.5001],
    };
  }
  const point = end === "start" ? arrow.points[0] : arrow.points.at(-1)!;
  const globalX = arrow.x + point[0];
  const globalY = arrow.y + point[1];
  const centerX = target.x + target.width / 2;
  const centerY = target.y + target.height / 2;
  const cos = Math.cos(-target.angle);
  const sin = Math.sin(-target.angle);
  const dx = globalX - centerX;
  const dy = globalY - centerY;
  const localX = centerX + dx * cos - dy * sin;
  const localY = centerY + dx * sin + dy * cos;
  const sizeFloor = BASE_BINDING_GAP + target.strokeWidth / 2;
  const fx = (localX - target.x) / Math.max(target.width, sizeFloor);
  const fy = (localY - target.y) / Math.max(target.height, sizeFloor);
  return {
    elementId: target.id,
    mode: "orbit",
    fixedPoint: normalizeFixedPoint(fx, fy),
  };
}

export function normalizeText(value: string): string {
  return value.replace(/\r\n|\r/g, "\n").replace(/\t/g, "        ");
}

function isBindableShape(
  element: ExcalidrawElement | undefined,
): element is ExcalidrawShapeElement {
  return (
    element?.type === "rectangle" ||
    element?.type === "ellipse" ||
    element?.type === "diamond"
  );
}

function attachBoundArrow(target: ExcalidrawShapeElement, arrowId: string) {
  const existing = target.boundElements ?? [];
  if (existing.some((entry) => entry.id === arrowId)) return;
  target.boundElements = [...existing, { id: arrowId, type: "arrow" }];
}

function buildBase(
  raw: Record<string, unknown>,
  id: string,
  index: number,
  timestamp: number,
): ExcalidrawElementBase {
  const base: ExcalidrawElementBase = {
    id,
    type: String(raw.type),
    x: Number(raw.x ?? 0),
    y: Number(raw.y ?? 0),
    width: Number(raw.width ?? 0),
    height: Number(raw.height ?? 0),
    angle: Number(raw.angle ?? 0),
    strokeColor:
      typeof raw.strokeColor === "string"
        ? raw.strokeColor
        : DEFAULT_ELEMENT_PROPS.strokeColor,
    backgroundColor:
      typeof raw.backgroundColor === "string"
        ? raw.backgroundColor
        : DEFAULT_ELEMENT_PROPS.backgroundColor,
    fillStyle:
      typeof raw.fillStyle === "string"
        ? (raw.fillStyle as FillStyle)
        : (DEFAULT_ELEMENT_PROPS.fillStyle as FillStyle),
    strokeWidth:
      typeof raw.strokeWidth === "number"
        ? raw.strokeWidth
        : DEFAULT_ELEMENT_PROPS.strokeWidth,
    strokeStyle:
      typeof raw.strokeStyle === "string"
        ? (raw.strokeStyle as StrokeStyle)
        : (DEFAULT_ELEMENT_PROPS.strokeStyle as StrokeStyle),
    roughness:
      typeof raw.roughness === "number"
        ? raw.roughness
        : DEFAULT_ELEMENT_PROPS.roughness,
    opacity:
      typeof raw.opacity === "number"
        ? raw.opacity
        : DEFAULT_ELEMENT_PROPS.opacity,
    groupIds: Array.isArray(raw.groupIds) ? [...raw.groupIds] : [],
    frameId: null,
    index: fractionalIndex(index),
    roundness: (raw.roundness as Roundness | undefined) ?? null,
    seed: seedSequence.start + index * seedSequence.step,
    version: 1,
    versionNonce: 0,
    isDeleted: false,
    boundElements: null,
    updated: timestamp,
    created: timestamp,
    link: typeof raw.link === "string" ? raw.link : null,
    locked:
      typeof raw.locked === "boolean"
        ? raw.locked
        : DEFAULT_ELEMENT_PROPS.locked,
  };
  if (raw.customData && typeof raw.customData === "object")
    base.customData = { ...(raw.customData as Record<string, unknown>) };
  return base;
}

export function materializeElements(
  rawElements: readonly Record<string, unknown>[],
): ExcalidrawElement[] {
  const prefix = createUniquePrefix();
  const timestamp = Date.now();
  const idMap = new Map<string, string>();
  const usedIds = new Set<string>();
  const elementsById = new Map<string, ExcalidrawElement>();
  const pendingBindings: {
    arrow: ExcalidrawArrowElement;
    startId?: string;
    endId?: string;
  }[] = [];

  const elements: ExcalidrawElement[] = rawElements.map((raw, index) => {
    const rawId = typeof raw.id === "string" && raw.id ? raw.id : undefined;
    let id = rawId ? `${prefix}-${rawId}` : `${prefix}-e${index}`;
    let collision = 1;
    while (usedIds.has(id)) id = `${prefix}-e${index}-${collision++}`;
    usedIds.add(id);
    if (rawId && !idMap.has(rawId)) idMap.set(rawId, id);

    const base = buildBase(raw, id, index, timestamp);
    let element: ExcalidrawElement;
    switch (raw.type) {
      case "rectangle":
      case "diamond":
        element = { ...base, type: raw.type };
        break;
      case "ellipse":
        element = { ...base, type: "ellipse", arc: null };
        break;
      case "line": {
        const points = (raw.points as ElementPoint[]).map(([px, py]) => [
          px,
          py,
        ]) as ElementPoint[];
        element = {
          ...base,
          ...sizeFromPoints(points),
          type: "line",
          points,
          startBinding: null,
          endBinding: null,
          startArrowhead: null,
          endArrowhead: null,
          polygon: false,
        };
        break;
      }
      case "arrow": {
        const points = (raw.points as ElementPoint[]).map(([px, py]) => [
          px,
          py,
        ]) as ElementPoint[];
        const rawSegments = Array.isArray(raw.fixedSegments)
          ? (raw.fixedSegments as FixedSegment[])
          : [];
        const elbowed =
          raw.elbowed === true && rawSegments.length > 0 && points.length >= 4;
        const arrow: ExcalidrawArrowElement = {
          ...base,
          ...sizeFromPoints(points),
          roundness: elbowed ? null : base.roundness,
          type: "arrow",
          points,
          startBinding: null,
          endBinding: null,
          startArrowhead: (raw.startArrowhead as Arrowhead | null) ?? null,
          endArrowhead: (raw.endArrowhead as Arrowhead | null) ?? null,
          elbowed,
          ...(elbowed
            ? {
                fixedSegments: rawSegments.map((segment) => ({
                  start: [...segment.start] as ElementPoint,
                  end: [...segment.end] as ElementPoint,
                  index: segment.index,
                })),
                startIsSpecial: false,
                endIsSpecial: false,
              }
            : {}),
        };
        const startId = (raw.start as { id?: string } | undefined)?.id;
        const endId = (raw.end as { id?: string } | undefined)?.id;
        if (startId || endId) pendingBindings.push({ arrow, startId, endId });
        element = arrow;
        break;
      }
      case "text": {
        const fontFamily = (raw.fontFamily ??
          DEFAULT_FONT_FAMILY) as FontFamilyValue;
        const fontSize =
          typeof raw.fontSize === "number" ? raw.fontSize : DEFAULT_FONT_SIZE;
        const lineHeight =
          typeof raw.lineHeight === "number"
            ? raw.lineHeight
            : getLineHeight(fontFamily);
        const text = normalizeText(
          typeof raw.text === "string" ? raw.text : "",
        );
        const lines = text.split("\n").length;
        element = {
          ...base,
          type: "text",
          text,
          fontSize,
          baseFontSize: null,
          fontFamily,
          textAlign: DEFAULT_TEXT_ALIGN,
          verticalAlign: DEFAULT_VERTICAL_ALIGN,
          width: typeof raw.width === "number" ? raw.width : 0,
          height:
            typeof raw.height === "number"
              ? raw.height
              : lineHeight * fontSize * lines,
          containerId: null,
          originalText: text,
          autoResize: true,
          lineHeight,
          labelPosition: null,
        };
        break;
      }
      default:
        throw new Error(`Unsupported element type "${String(raw.type)}"`);
    }

    elementsById.set(id, element);
    return element;
  });

  for (const { arrow, startId, endId } of pendingBindings) {
    const startTarget = startId
      ? elementsById.get(idMap.get(startId) ?? "")
      : undefined;
    if (isBindableShape(startTarget)) {
      arrow.startBinding = computeBinding(arrow, startTarget, "start");
      attachBoundArrow(startTarget, arrow.id);
    }
    const endTarget = endId
      ? elementsById.get(idMap.get(endId) ?? "")
      : undefined;
    if (isBindableShape(endTarget)) {
      arrow.endBinding = computeBinding(arrow, endTarget, "end");
      attachBoundArrow(endTarget, arrow.id);
    }
  }

  return elements;
}
