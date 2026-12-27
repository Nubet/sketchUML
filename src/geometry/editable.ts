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
  width: number;
  height: number;
}

type Arrowhead =
  "arrow" | "triangle" | "triangle_outline" | "diamond" | "diamond_outline";

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

let fallbackGroupCounter = 0;

function createGroupPrefix(): string {
  if (typeof globalThis.crypto?.randomUUID === "function")
    return globalThis.crypto.randomUUID().slice(0, 8);
  return `${++fallbackGroupCounter}-${Math.random().toString(36).slice(2, 10)}`;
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
  const id = owner.getAttribute("id");
  if (id) return id;
  const uid = owner.getAttribute("data-entity-uid");
  if (!uid) return undefined;
  if (owner.matches(".participant-tail")) return `${uid}-tail`;
  if (owner.matches(".participant-head")) return `${uid}-head`;
  return uid;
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
  const result: Point[] = [{ ...points[0] }];
  for (let i = 1; i < points.length; i++) {
    const prev = result.at(-1)!;
    const curr = { ...points[i] };
    const dx = Math.abs(curr.x - prev.x);
    const dy = Math.abs(curr.y - prev.y);
    if (dx <= 1 && dy <= 1) {
      if (i === points.length - 1 && result.length >= 2) {
        result[result.length - 1] =
          dx <= dy ? { x: prev.x, y: curr.y } : { x: curr.x, y: prev.y };
        if (dx <= dy) curr.x = prev.x;
        else curr.y = prev.y;
        if (distance(result.at(-1)!, curr) > 0.25) result.push(curr);
      }
      continue;
    }
    if (dx <= 1) curr.x = prev.x;
    else if (dy <= 1) curr.y = prev.y;
    else return null;
    result.push(curr);
  }
  const collapsed: Point[] = [result[0]];
  for (let i = 1; i < result.length; i++) {
    const curr = result[i];
    const prev = collapsed.at(-1)!;
    if (distance(prev, curr) <= 0.25) continue;
    if (
      collapsed.length >= 2 &&
      ((collapsed.at(-2)!.x === prev.x && prev.x === curr.x) ||
        (collapsed.at(-2)!.y === prev.y && prev.y === curr.y))
    ) {
      collapsed[collapsed.length - 1] = curr;
      continue;
    }
    collapsed.push(curr);
  }
  for (let i = 1; i < collapsed.length; i++) {
    if (
      collapsed[i].x !== collapsed[i - 1].x &&
      collapsed[i].y !== collapsed[i - 1].y
    )
      return null;
  }
  return collapsed;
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

function shapeArea(shape: Shape): number {
  return shape.width * shape.height;
}

function titleBand(
  entry: TextEntry,
  clusterStyle: { fill?: string; opacity?: number } | undefined,
  preset: RenderConfig,
): Record<string, unknown> | null {
  const { element } = entry;
  const text = (element.text as string) || "";
  if (!text.trim()) return null;
  const hasClusterFill =
    clusterStyle?.fill &&
    clusterStyle.fill !== "transparent" &&
    (preset.export.background !== false ||
      clusterStyle.fill !== preset.appearance.paper);
  const fill = hasClusterFill
    ? clusterStyle.fill
    : preset.export.background !== false
      ? preset.appearance.paper
      : undefined;
  if (!fill) return null;
  const x = element.x as number;
  const y = element.y as number;
  const padX = 6;
  const padY = 3;
  const opacity =
    clusterStyle?.opacity !== undefined
      ? clusterStyle.opacity
      : preset.style?.opacity;
  const lines = text.split("\n");
  const height =
    lines.length > 1
      ? Math.max(12, entry.height * lines.length)
      : Math.max(12, entry.height);
  return {
    type: "rectangle",
    x: x - padX,
    y: y - padY,
    width: Math.max(12, entry.width) + padX * 2,
    height: height + padY * 2,
    angle: (element.angle as number) || 0,
    strokeColor: "transparent",
    backgroundColor: fill,
    fillStyle: "solid",
    roughness: 0,
    strokeWidth: 0,
    ...(opacity !== undefined ? { opacity } : {}),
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

function shouldReplacePrimary(
  existing: Shape | undefined,
  next: Shape,
): boolean {
  if (!existing) return true;
  if (next.type === "rectangle" && existing.type !== "rectangle") return true;
  if (next.type !== "rectangle" && existing.type === "rectangle") return false;
  return shapeArea(next) > shapeArea(existing);
}

export function toEditableElements(
  ordered: OrderedEntry[],
  textEntries: TextEntry[],
  preset: RenderConfig,
): Record<string, unknown>[] {
  const bindableIds = new Map<
    string,
    { id: string; shape: Shape; bounds: Bounds }
  >();
  const ownerGroups = new Map<string, string>();
  const clusterStyles = new Map<Element, { fill?: string; opacity?: number }>();
  const groupPrefix = createGroupPrefix();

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
    if (cluster) {
      const current = clusterStyles.get(cluster) ?? {};
      const bg = entry.element.backgroundColor;
      const op = entry.element.opacity;
      if (!current.fill && typeof bg === "string" && bg !== "transparent")
        current.fill = bg;
      if (current.opacity === undefined && typeof op === "number")
        current.opacity = op;
      clusterStyles.set(cluster, current);
    }
    if (!owner) continue;
    const key = ownerKey(owner);
    if (!key) continue;
    if (entry.shape && owner.matches(".entity") && !isActorEntity(owner)) {
      const existing = bindableIds.get(key);
      if (shouldReplacePrimary(existing?.shape, entry.shape)) {
        bindableIds.set(key, {
          id: key,
          shape: entry.shape,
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
        const signature = `${Math.round(meta.tip.x)}:${Math.round(meta.tip.y)}:${head}`;
        if (usedMarkers.has(signature)) continue;
        usedMarkers.add(signature);
        let slot: "start" | "end" = startDist < endDist ? "start" : "end";
        if (
          slot === "start" &&
          startArrowhead !== null &&
          endArrowhead === null
        )
          slot = "end";
        else if (
          slot === "end" &&
          endArrowhead !== null &&
          startArrowhead === null
        )
          slot = "start";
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
        if (first && second && first.id === second.id) {
          startBinding = { id: first.id };
          endBinding = { id: first.id };
        } else if (first && second) {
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
        ...(base.opacity !== undefined ? { opacity: base.opacity } : {}),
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
      if (
        candidate &&
        !assignedShapeIds.has(candidate.id) &&
        candidate.shape === entry.shape
      ) {
        element.id = candidate.id;
        assignedShapeIds.add(candidate.id);
      }
    }

    if (!owner && entry.node.closest(".cluster")) containers.push(element);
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
      const band = titleBand(entry, clusterStyles.get(cluster), preset);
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
