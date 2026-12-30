import type { GeometryElement } from "../../elements/geometry.ts";
import type { RenderConfig } from "../../config.ts";
import type { Point } from "../points.ts";
import type { MarkerMeta, Stroke } from "../shapes.ts";
import { distance } from "../points.ts";
import { resolveEdgeBindings } from "./binding.ts";
import {
  dedupePoints,
  evenOutRoute,
  fixedSegmentsFor,
  joinSegments,
  lengthenRouteEnds,
  snapOrthogonal,
} from "./route.ts";
import type { BindableTarget, EdgeGroup, OrderedEntry } from "./types.ts";

type Arrowhead =
  "arrow" | "triangle" | "triangle_outline" | "diamond" | "diamond_outline";

function toArrowhead(meta: MarkerMeta): Arrowhead {
  if (meta.kind === "diamond")
    return meta.hollow ? "diamond_outline" : "diamond";
  if (meta.kind === "triangle")
    return meta.hollow ? "triangle_outline" : "triangle";
  if (meta.kind === "message") return "triangle";
  return "arrow";
}

function assignMarkers(
  points: Point[],
  markers: Stroke[],
): { startArrowhead: Arrowhead | null; endArrowhead: Arrowhead | null } {
  let startArrowhead: Arrowhead | null = null;
  let endArrowhead: Arrowhead | null = null;
  const usedMarkers = new Set<string>();
  for (const marker of markers) {
    const meta = marker.markerMeta;
    if (!meta) continue;
    const head = toArrowhead(meta);
    const signature = `${Math.round(meta.tip.x)}:${Math.round(meta.tip.y)}:${head}`;
    if (usedMarkers.has(signature)) continue;
    usedMarkers.add(signature);
    const startDist = distance(points[0], meta.tip);
    const endDist = distance(points.at(-1)!, meta.tip);
    let slot: "start" | "end" = startDist < endDist ? "start" : "end";
    if (slot === "start" && startArrowhead !== null && endArrowhead === null)
      slot = "end";
    else if (slot === "end" && endArrowhead !== null && startArrowhead === null)
      slot = "start";
    if (slot === "start") {
      startArrowhead = head;
      points[0] = { ...meta.tip };
    } else {
      endArrowhead = head;
      points[points.length - 1] = { ...meta.tip };
    }
  }
  return { startArrowhead, endArrowhead };
}

export function groupEdges(
  ordered: OrderedEntry[],
  findEdge: (node: SVGElement) => Element | null,
): Map<Element, EdgeGroup> {
  const groups = new Map<Element, EdgeGroup>();
  for (const entry of ordered) {
    if (!entry.stroke) continue;
    const edge = findEdge(entry.node);
    if (!edge) continue;
    let group = groups.get(edge);
    if (!group) {
      group = { edge, entries: [], shafts: [], markers: [] };
      groups.set(edge, group);
    }
    group.entries.push(entry);
    if (entry.stroke.marker) group.markers.push(entry.stroke);
    else group.shafts.push(entry.stroke);
  }
  return groups;
}

export function buildEdgeElements(
  group: EdgeGroup,
  preset: RenderConfig,
  bindable: boolean,
  targets: Map<string, BindableTarget>,
  emittedIds: Set<string>,
): GeometryElement[] {
  const joined =
    group.shafts.length > 0
      ? joinSegments(group.shafts.map((stroke) => stroke.points))
      : null;
  if (!joined) return group.entries.map((member) => member.element);

  const points = dedupePoints(joined);
  const { startArrowhead, endArrowhead } = assignMarkers(points, group.markers);
  const shaftEntry =
    group.entries.find((member) => member.stroke && !member.stroke.marker) ??
    group.entries[0];
  const base = shaftEntry.element;
  const bindings = bindable
    ? resolveEdgeBindings(group.edge, points, targets, emittedIds)
    : {};

  const elbowPoints = preset.elbow ? snapOrthogonal(points) : null;
  const isElbowed = Boolean(elbowPoints && elbowPoints.length >= 4);
  const routedPoints = isElbowed
    ? elbowPoints!
    : base.roundness !== null
      ? evenOutRoute(lengthenRouteEnds(points))
      : lengthenRouteEnds(points);
  const localPoints = routedPoints.map(
    (point) =>
      [point.x - routedPoints[0].x, point.y - routedPoints[0].y] as [
        number,
        number,
      ],
  );

  const arrow: GeometryElement = {
    type: "arrow",
    x: routedPoints[0].x,
    y: routedPoints[0].y,
    points: localPoints,
    strokeColor: base.strokeColor,
    strokeWidth: base.strokeWidth,
    strokeStyle: base.strokeStyle,
    roughness: base.roughness,
    ...(base.opacity !== undefined ? { opacity: base.opacity } : {}),
    startArrowhead,
    endArrowhead,
    roundness: isElbowed ? null : base.roundness,
    ...(bindings.start ? { start: bindings.start } : {}),
    ...(bindings.end ? { end: bindings.end } : {}),
    ...(isElbowed
      ? {
          elbowed: true,
          fixedSegments: fixedSegmentsFor(localPoints),
        }
      : {}),
  };
  return [arrow];
}
