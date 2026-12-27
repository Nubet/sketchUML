import type { RenderConfig } from "../config.ts";
import { distance, type Point } from "./points.ts";
import type { MarkerMeta, Shape, Stroke } from "./shapes.ts";

export interface OrderedEntry {
  node: SVGElement;
  stroke?: Stroke;
  shape?: Shape;
  element: Record<string, unknown>;
}

export interface TextEntry {
  node: SVGTextElement;
  element: Record<string, unknown>;
}

type Arrowhead =
  "arrow" | "triangle" | "triangle_outline" | "diamond" | "diamond_outline";

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function ownerGroup(node: Element): Element | null {
  return node.closest(".entity,.participant-head,.participant-tail");
}

function isActorEntity(owner: Element): boolean {
  return (
    owner.matches(".entity") &&
    owner.querySelector("ellipse") !== null &&
    owner.querySelector("rect") === null &&
    owner.querySelector("path") !== null
  );
}
function ownerKey(owner: Element): string | undefined {
  return (
    owner.getAttribute("id") ||
    owner.getAttribute("data-entity-uid") ||
    undefined
  );
}

function toArrowhead(meta: MarkerMeta): Arrowhead {
  if (meta.kind === "diamond")
    return meta.hollow ? "diamond_outline" : "diamond";
  if (meta.kind === "triangle")
    return meta.hollow ? "triangle_outline" : "triangle";
  if (meta.kind === "message") return "triangle";
  return "arrow";
}

function joinSegments(segments: Point[][]): Point[] | null {
  if (segments.length === 1) return [...segments[0]];
  const remaining = segments.map((points) => [...points]);
  const path = remaining.shift()!;
  while (remaining.length > 0) {
    const end = path.at(-1)!;
    const start = path[0];
    let matched = false;
    for (let i = 0; i < remaining.length; i++) {
      const seg = remaining[i];
      if (distance(end, seg[0]) < 1.5) {
        path.push(...seg.slice(1));
        remaining.splice(i, 1);
        matched = true;
        break;
      }
      if (distance(end, seg.at(-1)!) < 1.5) {
        path.push(...seg.slice(0, -1).reverse());
        remaining.splice(i, 1);
        matched = true;
        break;
      }
      if (distance(start, seg.at(-1)!) < 1.5) {
        path.unshift(...seg.slice(0, -1));
        remaining.splice(i, 1);
        matched = true;
        break;
      }
      if (distance(start, seg[0]) < 1.5) {
        path.unshift(...seg.slice(1).reverse());
        remaining.splice(i, 1);
        matched = true;
        break;
      }
    }
    if (!matched) return null;
  }
  return path;
}

function snapOrthogonal(points: Point[]): Point[] | null {
  const snapped = points.map((p) => ({ ...p }));
  for (let i = 1; i < snapped.length; i++) {
    const prev = snapped[i - 1];
    const curr = snapped[i];
    const dx = Math.abs(curr.x - prev.x);
    const dy = Math.abs(curr.y - prev.y);
    if (dx <= 1 && dy > 1) curr.x = prev.x;
    else if (dy <= 1 && dx > 1) curr.y = prev.y;
    else if (dx > 1 || dy > 1) return null;
  }
  return snapped;
}

function distanceToBounds(point: Point, bounds: Bounds): number {
  const dx = Math.max(bounds.left - point.x, 0, point.x - bounds.right);
  const dy = Math.max(bounds.top - point.y, 0, point.y - bounds.bottom);
  return Math.hypot(dx, dy);
}

function shapeBounds(shape: Shape): Bounds {
  return {
    left: shape.x,
    right: shape.x + shape.width,
    top: shape.y,
    bottom: shape.y + shape.height,
  };
}

function titleBand(
  entry: TextEntry,
  containerFill: string | undefined,
  paper: string,
): Record<string, unknown> | null {
  const { element } = entry;
  const x = element.x as number;
  const y = element.y as number;
  const fontSize = (element.fontSize as number) || 20;
  const text = (element.text as string) || "";
  if (!text.trim()) return null;
  const width = Math.max(24, text.length * fontSize * 0.62) + 12;
  const height = fontSize * 1.25 + 6;
  const background =
    containerFill && containerFill !== "transparent" ? containerFill : paper;
  return {
    type: "rectangle",
    x: x - 6,
    y: y - 3,
    width,
    height,
    strokeColor: "transparent",
    backgroundColor: background,
    fillStyle: "solid",
    roughness: 0,
    strokeWidth: 0,
  };
}

function dedupePoints(points: Point[]): Point[] {
  const result: Point[] = [];
  for (const point of points) {
    const prev = result.at(-1);
    if (!prev || distance(prev, point) > 0.25) result.push(point);
  }
  return result.length >= 2 ? result : points.slice(0, 2);
}

export function toEditableElements(
  ordered: OrderedEntry[],
  textEntries: TextEntry[],
  preset: RenderConfig,
): Record<string, unknown>[] {
  const bindableIds = new Map<string, { id: string; bounds: Bounds }>();
  const ownerGroups = new Map<string, string>();
  const clusterFills = new Map<Element, string>();
  const groupPrefix = globalThis.crypto.randomUUID().slice(0, 8);

  const registerGroup = (owner: Element): string | undefined => {
    const key = ownerKey(owner);
    if (!key) return undefined;
    let groupId = ownerGroups.get(key);
    if (!groupId) {
      groupId = `group-${groupPrefix}-${key}`;
      ownerGroups.set(key, groupId);
    }
    return groupId;
  };

  for (const entry of ordered) {
    const owner = ownerGroup(entry.node);
    const cluster = !owner ? entry.node.closest(".cluster") : null;
    if (cluster && !clusterFills.has(cluster)) {
      const bg = entry.element.backgroundColor;
      if (typeof bg === "string" && bg !== "transparent")
        clusterFills.set(cluster, bg);
    }
    if (!owner) continue;
    const key = ownerKey(owner);
    if (!key) continue;
    if (entry.shape && owner.matches(".entity") && !isActorEntity(owner)) {
      const existing = bindableIds.get(key);
      const isPreferred = entry.shape.type === "rectangle";
      if (!existing || isPreferred) {
        bindableIds.set(key, {
          id: key,
          bounds: shapeBounds(entry.shape),
        });
      }
    }
  }

  const emittedBindableIds = new Set(
    Array.from(bindableIds.values(), (value) => value.id),
  );
  const assignedShapeIds = new Set<string>();
  const edgeGroups = new Map<
    Element,
    { entries: OrderedEntry[]; shafts: Stroke[]; markers: Stroke[] }
  >();

  for (const entry of ordered) {
    const edge = entry.node.closest(".link,.message");
    if (!edge || !entry.stroke) continue;
    let group = edgeGroups.get(edge);
    if (!group) {
      group = { entries: [], shafts: [], markers: [] };
      edgeGroups.set(edge, group);
    }
    group.entries.push(entry);
    if (entry.stroke.marker) group.markers.push(entry.stroke);
    else group.shafts.push(entry.stroke);
  }

  const containers: Record<string, unknown>[] = [];
  const arrows: Record<string, unknown>[] = [];
  const lifelines: Record<string, unknown>[] = [];
  const nodes: Record<string, unknown>[] = [];
  const handledEdges = new Set<Element>();

  for (const entry of ordered) {
    const edge = entry.node.closest(".link,.message");
    if (edge && entry.stroke) {
      if (handledEdges.has(edge)) continue;
      handledEdges.add(edge);
      const group = edgeGroups.get(edge)!;
      const joined =
        group.shafts.length > 0
          ? joinSegments(group.shafts.map((stroke) => stroke.points))
          : null;
      if (!joined) {
        for (const member of group.entries) arrows.push(member.element);
        continue;
      }

      const points = dedupePoints(joined);
      let startArrowhead: Arrowhead | null = null;
      let endArrowhead: Arrowhead | null = null;
      const usedMarkers = new Set<string>();
      for (const marker of group.markers) {
        const meta = marker.markerMeta;
        if (!meta) continue;
        const head = toArrowhead(meta);
        const startDist = distance(points[0], meta.tip);
        const endDist = distance(points.at(-1)!, meta.tip);
        const slot = startDist < endDist ? "start" : "end";
        const signature = `${slot}:${Math.round(meta.tip.x)}:${Math.round(meta.tip.y)}:${head}`;
        if (usedMarkers.has(signature)) continue;
        usedMarkers.add(signature);
        if (slot === "start") {
          startArrowhead = head;
          points[0] = { ...meta.tip };
        } else {
          endArrowhead = head;
          points[points.length - 1] = { ...meta.tip };
        }
      }

      const shaftEntry =
        group.entries.find(
          (member) => member.stroke && !member.stroke.marker,
        ) ?? group.entries[0];
      const base = shaftEntry.element;
      const localPoints = points.map((p) => [
        p.x - points[0].x,
        p.y - points[0].y,
      ]);

      const isLink = edge.matches(".link");
      let startBinding: { id: string } | undefined;
      let endBinding: { id: string } | undefined;
      if (isLink) {
        const e1 = edge.getAttribute("data-entity-1");
        const e2 = edge.getAttribute("data-entity-2");
        const first = e1 ? bindableIds.get(e1) : undefined;
        const second = e2 ? bindableIds.get(e2) : undefined;
        if (first && second && first.id !== second.id) {
          const normalScore =
            distanceToBounds(points[0], first.bounds) +
            distanceToBounds(points.at(-1)!, second.bounds);
          const reversedScore =
            distanceToBounds(points[0], second.bounds) +
            distanceToBounds(points.at(-1)!, first.bounds);
          if (normalScore <= reversedScore) {
            startBinding = { id: first.id };
            endBinding = { id: second.id };
          } else {
            startBinding = { id: second.id };
            endBinding = { id: first.id };
          }
        } else if (first) {
          const dStart = distanceToBounds(points[0], first.bounds);
          const dEnd = distanceToBounds(points.at(-1)!, first.bounds);
          if (dStart <= dEnd) startBinding = { id: first.id };
          else endBinding = { id: first.id };
        } else if (second) {
          const dStart = distanceToBounds(points[0], second.bounds);
          const dEnd = distanceToBounds(points.at(-1)!, second.bounds);
          if (dStart <= dEnd) startBinding = { id: second.id };
          else endBinding = { id: second.id };
        }
      }

      if (startBinding && !emittedBindableIds.has(startBinding.id))
        startBinding = undefined;
      if (endBinding && !emittedBindableIds.has(endBinding.id))
        endBinding = undefined;

      const elbowPoints = preset.elbow ? snapOrthogonal(points) : null;
      const isElbowed = Boolean(elbowPoints && elbowPoints.length >= 4);
      const finalPoints = isElbowed
        ? elbowPoints!.map((p) => [
            p.x - elbowPoints![0].x,
            p.y - elbowPoints![0].y,
          ])
        : localPoints;

      const arrow: Record<string, unknown> = {
        type: "arrow",
        x: isElbowed ? elbowPoints![0].x : points[0].x,
        y: isElbowed ? elbowPoints![0].y : points[0].y,
        points: finalPoints,
        strokeColor: base.strokeColor,
        strokeWidth: base.strokeWidth,
        strokeStyle: base.strokeStyle,
        roughness: base.roughness,
        opacity: base.opacity,
        startArrowhead,
        endArrowhead,
        roundness: isElbowed ? null : base.roundness,
        ...(startBinding ? { start: startBinding } : {}),
        ...(endBinding ? { end: endBinding } : {}),
        ...(isElbowed
          ? {
              elbowed: true,
              fixedSegments: finalPoints.slice(2, -1).map((end, index) => ({
                start: finalPoints[index + 1],
                end,
                index: index + 2,
              })),
            }
          : {}),
      };
      arrows.push(arrow);
      continue;
    }

    const owner = ownerGroup(entry.node);
    const groupId = owner ? registerGroup(owner) : undefined;
    const element = { ...entry.element };
    if (groupId) element.groupIds = [groupId];

    if (owner && owner.matches(".entity") && entry.shape) {
      const key = ownerKey(owner);
      const candidate = key ? bindableIds.get(key) : undefined;
      const bounds = shapeBounds(entry.shape);
      if (
        candidate &&
        !assignedShapeIds.has(candidate.id) &&
        candidate.bounds.left === bounds.left &&
        candidate.bounds.top === bounds.top &&
        candidate.bounds.right === bounds.right &&
        candidate.bounds.bottom === bounds.bottom
      ) {
        element.id = candidate.id;
        assignedShapeIds.add(candidate.id);
      }
    }

    if (entry.node.closest(".cluster")) containers.push(element);
    else if (entry.node.closest(".participant-lifeline"))
      lifelines.push(element);
    else nodes.push(element);
  }

  for (const arrow of arrows) {
    if (arrow.type !== "arrow") continue;
    const start = arrow.start as { id: string } | undefined;
    const end = arrow.end as { id: string } | undefined;
    if (start && !assignedShapeIds.has(start.id)) delete arrow.start;
    if (end && !assignedShapeIds.has(end.id)) delete arrow.end;
  }

  const titleBands: Record<string, unknown>[] = [];
  const texts: Record<string, unknown>[] = [];
  for (const entry of textEntries) {
    const owner = ownerGroup(entry.node);
    const groupId = owner ? registerGroup(owner) : undefined;
    const element = { ...entry.element };
    if (groupId) element.groupIds = [groupId];
    const cluster = !owner ? entry.node.closest(".cluster") : null;
    if (cluster) {
      const band = titleBand(
        entry,
        clusterFills.get(cluster),
        preset.appearance.paper,
      );
      if (band) titleBands.push(band);
    }
    texts.push(element);
  }

  return [
    ...containers,
    ...lifelines,
    ...arrows,
    ...titleBands,
    ...nodes,
    ...texts,
  ];
}
