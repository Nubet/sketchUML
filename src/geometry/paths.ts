import { absolutize, normalize, parsePath } from "path-data-parser";
import { distance, midpoint, projection, type Point } from "./points.ts";

// Subdivide in output coordinates so tight bends retain more points than straight runs.
export function cubic(
  out: Point[],
  b: Point,
  c: Point,
  d: Point,
  tolerance: number,
  depth = 0,
) {
  const a = out[out.length - 1];
  if (
    depth >= 12 ||
    Math.max(
      distance(b, projection(b, a, d)),
      distance(c, projection(c, a, d)),
    ) <= tolerance
  ) {
    out.push(d);
    return;
  }
  const ab = midpoint(a, b),
    bc = midpoint(b, c),
    cd = midpoint(c, d);
  const left = midpoint(ab, bc),
    right = midpoint(bc, cd);
  cubic(out, ab, left, midpoint(left, right), tolerance, depth + 1);
  cubic(out, right, cd, d, tolerance, depth + 1);
}

// PlantUML also writes straight and orthogonal routes as cubic commands.
// Only an open, tangent-continuous chain may be interpolated as one curve.
export function smoothRoute(d: string, points: Point[], tolerance: number) {
  if (
    points.length < 3 ||
    points.length > 64 ||
    distance(points[0], points.at(-1)!) <= tolerance
  )
    return false;
  const [move, ...commands] = absolutize(parsePath(d));
  if (move?.key !== "M" || !commands.length) return false;
  let [x, y] = move.data;
  let incoming: number[] | undefined;
  for (const { key, data } of commands) {
    if (key !== "C") return false;
    const [ax, ay, bx, by, ex, ey] = data;
    const dx = ax - x,
      dy = ay - y;
    if (incoming) {
      const [u, v] = incoming;
      // Allow rounding of SVG control coordinates, but no cusps or turns.
      if (
        u * dx + v * dy <= 0 ||
        Math.abs(u * dy - v * dx) >
          Math.sin(Math.PI / 180) * Math.hypot(u, v) * Math.hypot(dx, dy)
      )
        return false;
    }
    incoming = [ex - bx, ey - by];
    x = ex;
    y = ey;
  }
  const first = points[0],
    last = points.at(-1)!;
  return points.some(
    (p) => distance(p, projection(p, first, last)) > tolerance,
  );
}

export function subpaths(
  d: string,
  matrix: import("./points").Matrix,
  tolerance: number,
) {
  const paths: Point[][] = [];
  let points: Point[] = [];
  for (const { key, data } of normalize(absolutize(parsePath(d)))) {
    const point = (i: number) =>
      matrix.transformPoint({ x: data[i], y: data[i + 1] });
    switch (key) {
      case "M":
        points = [point(0)];
        paths.push(points);
        break;
      case "L":
        points.push(point(0));
        break;
      case "C":
        cubic(points, point(0), point(2), point(4), tolerance);
        break;
      case "Z":
        points.push(points[0]);
        break;
    }
  }
  return paths.filter((path) => path.length > 1);
}
