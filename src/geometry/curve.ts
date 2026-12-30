import { along, distance, projection, type Point } from "./points.ts";
import { subpaths, smoothRoute, cubic } from "./paths.ts";

function within(points: Point[], path: Point[], limit: number) {
  return points.every((p) =>
    path.some(
      (end, j) =>
        j > 0 && distance(p, projection(p, path[j - 1], end)) <= limit,
    ),
  );
}

// RoughJS uses a uniform Catmull-Rom spline. Check in both directions
// so a shortcut across a tight turn cannot pass a one-way distance test.
function follows(knots: Point[], guide: Point[], tolerance: number) {
  const spline = [knots[0]];
  for (let i = 0; i < knots.length - 1; i++) {
    const b = knots[i],
      c = knots[i + 1],
      a = knots[i - 1] ?? b,
      d = knots[i + 2] ?? c;
    const control = (p: Point, from: Point, to: Point) => ({
      x: p.x + (to.x - from.x) / 6,
      y: p.y + (to.y - from.y) / 6,
    });
    cubic(spline, control(b, a, c), control(c, d, b), c, tolerance / 8);
  }
  // Reserve one eighth of the error budget for each flattening.
  const limit = tolerance * 0.75;
  return within(spline, guide, limit) && within(guide, spline, limit);
}

// Keep the connected ends, including the portion covered by the UML head.
// Even spacing prevents tiny flattened chords from amplifying pen jitter.
export function curveKnots(
  d: string,
  matrix: import("./points").Matrix,
  route: Point[],
  tolerance: number,
) {
  if (!smoothRoute(d, route, tolerance)) return;
  const [guide] = subpaths(d, matrix, tolerance / 8);
  guide[0] = route[0];
  guide[guide.length - 1] = route.at(-1)!;
  const lengths = [0];
  for (let i = 1; i < guide.length; i++)
    lengths.push(lengths[i - 1] + distance(guide[i - 1], guide[i]));
  const length = lengths.at(-1)!;
  if (!length) return;
  for (let count = 3; count <= Math.min(32, route.length * 2); count++) {
    const knots = [route[0]];
    let j = 1;
    for (let i = 1; i < count; i++) {
      const target = (i * length) / count;
      while (lengths[j] < target) j++;
      knots.push(
        along(
          guide[j - 1],
          guide[j],
          (target - lengths[j - 1]) / (lengths[j] - lengths[j - 1]),
        ),
      );
    }
    knots.push(route.at(-1)!);
    if (follows(knots, guide, tolerance)) return knots;
  }
}
