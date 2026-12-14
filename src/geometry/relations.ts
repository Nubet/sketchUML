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

interface ActorEndpoint {
  path: Point[];
  start: boolean;
  exit: Point;
}

function attachActor([top, bottom]: Point[], ends: ActorEndpoint[]) {
  // Keep the order in which the routes leave the actor's label box.
  ends.sort((a, b) => a.exit.y - b.exit.y);
  ends.forEach(({ path, start, exit }, index) => {
    const projected =
      distance(top, projection(exit, top, bottom)) /
      (distance(top, bottom) || 1);
    const t =
      ends.length === 1
        ? Math.max(0.15, Math.min(0.85, projected))
        : 0.46 + (0.43 * index) / (ends.length - 1);
    const anchor = along(top, bottom, t);
    if (exit.y > bottom.y)
      path[start ? 0 : path.length - 1] = { x: exit.x, y: anchor.y };
    if (start) path.unshift(anchor);
    else path.push(anchor);
  });
}

// PlantUML encodes ->> and -->> as two wings sharing a tip, followed
// by the horizontal shaft. Dash style is independent of head geometry.
function openMessage(parts: Stroke[]) {
  if (
    parts.length !== 3 ||
    !parts.every((s) => s.node.matches("line") && s.points.length === 2)
  )
    return;
  const [a, b, shaft] = parts;
  const [tip, left] = a.points;
  const [other, right] = b.points;
  if (
    distance(tip, other) > 0.01 ||
    Math.abs(left.y - right.y) < 0.01 ||
    Math.abs(shaft.points[0].y - shaft.points[1].y) > 0.01
  )
    return;
  return { tip, shaft, wings: [a, b] };
}

function snapTip(tip: Point, targets: number[], shapes: Shape[]) {
  const edges = shapes
    .filter(
      (s) =>
        s.activation && tip.y >= s.y - 0.1 && tip.y <= s.y + s.height + 0.1,
    )
    .flatMap((s) => [s.x, s.x + s.width]);
  const x = [...edges, ...targets].sort(
    (a, b) => Math.abs(a - tip.x) - Math.abs(b - tip.x),
  )[0];
  if (Math.abs(x - tip.x) < 6) tip.x = x;
}

export function connect(
  strokes: Stroke[],
  boundaries: Map<string, Point[]>,
  shapes: Shape[],
  style: RenderConfig["appearance"],
) {
  const groups = new Map<Element, Stroke[]>();
  const actors = new Map<Point[], ActorEndpoint[]>();
  const targets = strokes
    .filter((s) => s.node.closest(".participant-lifeline"))
    .map((s) => s.points[0].x);
  for (const stroke of strokes) {
    const group = stroke.node.closest(".link,.message");
    if (group) groups.set(group, [...(groups.get(group) ?? []), stroke]);
  }
  for (const [group, parts] of groups) {
    const open = group.matches(".message") && openMessage(parts);
    if (open) {
      const { tip, shaft, wings } = open;
      snapTip(tip, targets, shapes);
      const [a, b] = shaft.points;
      shaft.points[distance(a, tip) < distance(b, tip) ? 0 : 1] = tip;
      for (const wing of wings) {
        const { length, width } = style.markers.open;
        const side = Math.sign(wing.points[1].y - tip.y);
        const direction = Math.sign(wing.points[1].x - tip.x);
        wing.points = [
          tip,
          { x: tip.x + direction * length, y: tip.y + (side * width) / 2 },
        ];
        wing.marker = true;
      }
      continue;
    }
    const shaft = parts.find((s) => s.node.matches("line,path"));
    if (!shaft) continue;
    const vertices = shaft.points;
    const markers = parts.filter((s) => s.node.matches("polygon"));
    if (group.matches(".message")) {
      for (const marker of markers) snapTip(marker.points[1], targets, shapes);
    }
    for (const marker of markers) {
      // Self calls have three separate shafts. Attach to the segment
      // ending at the arrowhead, leaving the outbound leg intact.
      const tip = marker.points[1];
      const gap = (s: Stroke) =>
        Math.min(
          distance(s.points[0], tip),
          distance(s.points[s.points.length - 1], tip),
        );
      const segment = group.matches(".message")
        ? parts
            .filter((s) => s.node.matches("line,path"))
            .sort((a, b) => gap(a) - gap(b))[0]
        : shaft;
      resizeMarker(marker, segment, style);
    }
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
        const ends = actors.get(outline.o) ?? [];
        ends.push({ path: vertices, start: i === 0, exit: p });
        actors.set(outline.o, ends);
      } else if (distance(p, outline.target) < 6) vertices[i] = outline.target;
    }
  }
  for (const [torso, ends] of actors) attachActor(torso, ends);
}
