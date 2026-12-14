import type { RenderConfig } from "../config";
import { distance, midpoint, projection, along, type Point } from "./points";
import type { Stroke, Shape } from "./shapes";

function nearest(p: Point, outline: Point[]) {
  return outline
    .slice(1)
    .map((b, i) => projection(p, outline[i], b))
    .sort((a, b) => distance(a, p) - distance(b, p))[0];
}

function resizeMarker(
  marker: Stroke,
  shaft: Stroke,
  style: RenderConfig["appearance"],
) {
  const message = marker.node.closest(".message");
  const relation = marker.node.closest(".link")?.getAttribute("data-link-type");
  const vertices = marker.points.slice(0, -1);
  const triangle = vertices.length === 3;
  const diamond =
    (relation === "aggregation" || relation === "composition") &&
    vertices.length === 4 &&
    distance(
      midpoint(vertices[0], vertices[2]),
      midpoint(vertices[1], vertices[3]),
    ) < 0.1;
  if (vertices.length !== 4 && !triangle) return;
  const kind = triangle
    ? "triangle"
    : diamond
      ? "diamond"
      : message
        ? "message"
        : "open";
  const tip = vertices[message ? 1 : 0];
  const base = message
    ? midpoint(vertices[0], vertices[2])
    : midpoint(vertices[1], vertices[triangle ? 2 : 3]);
  const size = distance(tip, base);
  if (!size) return;
  const points = shaft.points;
  const index =
    distance(tip, points[0]) < distance(tip, points[points.length - 1])
      ? 0
      : points.length - 1;
  const { width, length } = style.markers[kind];
  const end = along(tip, base, length / size);
  const center = diamond ? midpoint(tip, end) : end;
  const wing = (sign: number) => ({
    x: center.x + (sign * (tip.y - base.y) * width) / (2 * size),
    y: center.y - (sign * (tip.x - base.x) * width) / (2 * size),
  });
  marker.marker = true;
  marker.dashed = false;
  marker.points = diamond
    ? [tip, wing(1), end, wing(-1), tip]
    : kind === "open"
      ? [wing(1), tip, wing(-1)]
      : [tip, wing(1), wing(-1), tip];
  marker.fill =
    kind === "open"
      ? "transparent"
      : triangle || (diamond && marker.node.getAttribute("fill") === "none")
        ? style.paper
        : style.ink;
  points[index] = kind === "open" ? tip : end;
}

export function connect(
  strokes: Stroke[],
  boundaries: Map<string, Point[]>,
  shapes: Shape[],
  style: RenderConfig["appearance"],
) {
  const groups = new Map<Element, Stroke[]>();
  for (const stroke of strokes) {
    const group = stroke.node.closest(".link,.message");
    if (group) groups.set(group, [...(groups.get(group) ?? []), stroke]);
  }
  for (const [group, parts] of groups) {
    const shaft = parts.find((s) => s.node.matches("line,path"));
    if (!shaft) continue;
    const vertices = shaft.points;
    const markers = parts.filter((s) => s.node.matches("polygon"));
    if (group.matches(".message")) {
      const targets = strokes
        .filter((s) => s.node.closest(".participant-lifeline"))
        .map((s) => s.points[0].x);
      for (const marker of markers) {
        const tip = marker.points[1];
        const edges = shapes
          .filter(
            (s) =>
              s.node.closest(".participant-lifeline") &&
              tip.y >= s.y - 0.1 &&
              tip.y <= s.y + s.height + 0.1,
          )
          .flatMap((s) => [s.x, s.x + s.width]);
        const x = [...edges, ...targets].sort(
          (a, b) => Math.abs(a - tip.x) - Math.abs(b - tip.x),
        )[0];
        if (Math.abs(x - tip.x) < 6) tip.x = x;
      }
    }
    for (const marker of markers) resizeMarker(marker, shaft, style);
    const outlines = ["data-entity-1", "data-entity-2"]
      .map((key) => boundaries.get(group.getAttribute(key) ?? ""))
      .filter((o) => o !== undefined);
    if (!outlines.length) continue;
    for (const i of [vertices.length - 1, 0]) {
      const p = vertices[i];
      if (markers.some((m) => m.points.includes(p))) continue;
      const outline = outlines
        .map((o) => ({ o, target: nearest(p, o) }))
        .sort((a, b) => distance(p, a.target) - distance(p, b.target))[0];
      // A stick figure's label can be much wider than its torso.
      if (outline.o.length === 2) {
        const [top, bottom] = outline.o;
        const t = Math.max(
          0.15,
          Math.min(
            0.85,
            distance(top, projection(p, top, bottom)) /
              (distance(top, bottom) || 1),
          ),
        );
        const anchor = along(top, bottom, t);
        if (p.y > bottom.y) vertices[i] = { x: p.x, y: anchor.y };
        if (i === 0) vertices.unshift(anchor);
        else vertices.push(anchor);
      } else if (distance(p, outline.target) < 6) vertices[i] = outline.target;
    }
  }
}
