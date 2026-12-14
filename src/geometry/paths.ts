import { absolutize, normalize, parsePath } from "path-data-parser";
import { distance, midpoint, projection, type Point } from "./points";

// Subdivide in output coordinates so tight bends retain more points than straight runs.
function cubic(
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

export function subpaths(d: string, matrix: DOMMatrix, tolerance: number) {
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
