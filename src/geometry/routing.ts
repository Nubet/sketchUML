import { distance, projection, type Point } from "./points.ts";
import type { Shape, Stroke } from "./shapes.ts";
export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export function crosses(box: Box, a: Point, b: Point) {
  let lo = 0,
    hi = 1;
  for (const [start, delta, min, max] of [
    [a.x, b.x - a.x, box.left, box.right],
    [a.y, b.y - a.y, box.top, box.bottom],
  ]) {
    if (delta === 0) {
      if (start < min || start > max) return false;
      continue;
    }
    const u = (min - start) / delta,
      v = (max - start) / delta;
    lo = Math.max(lo, Math.min(u, v));
    hi = Math.min(hi, Math.max(u, v));
  }
  return lo <= hi;
}

function corridor(a: Point, b: Point, gap: number): Box {
  return {
    left: Math.min(a.x, b.x) - gap,
    right: Math.max(a.x, b.x) + gap,
    top: Math.min(a.y, b.y) - gap,
    bottom: Math.max(a.y, b.y) + gap,
  };
}

// Keep both terminal tangents and any intentional detours around obstacles.
// Only shorten gentle bends when the chord has an unobstructed corridor.
export function simplifyRoutes(
  strokes: Stroke[],
  shapes: Shape[],
  labels: Box[],
  gap: number,
) {
  const obstacles = [
    ...labels,
    ...shapes
      .filter((s) => !s.node.closest(".cluster"))
      .map((s) => ({
        left: s.x - gap,
        right: s.x + s.width + gap,
        top: s.y - gap,
        bottom: s.y + s.height + gap,
      })),
  ];
  const segments = strokes
    .filter((s) => !s.node.closest(".cluster"))
    .flatMap((stroke) =>
      stroke.points.slice(1).map((b, i) => {
        const a = stroke.points[i];
        return {
          stroke,
          box: corridor(a, b, gap),
        };
      }),
    );
  for (const stroke of strokes) {
    const { points, node } = stroke;
    if (
      !node.matches(".link path") ||
      stroke.marker ||
      points.length < 5 ||
      points.length > 64
    )
      continue;
    const a = points[1],
      b = points[points.length - 2];
    const limit = Math.min(18, distance(a, b) * 0.08);
    if (
      points.slice(2, -2).some((p) => distance(p, projection(p, a, b)) > limit)
    )
      continue;
    if (
      obstacles.some((box) => crosses(box, a, b)) ||
      segments.some((s) => s.stroke !== stroke && crosses(s.box, a, b))
    )
      continue;
    obstacles.push(corridor(a, b, gap));
    stroke.points = [points[0], a, b, points[points.length - 1]];
  }
}
