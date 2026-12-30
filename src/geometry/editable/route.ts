import { distance, type Point } from "../points.ts";

const DEFAULT_MIN_STUB_LENGTH = 30;
const DEFAULT_MAX_SEGMENT_RATIO = 3;
const SEGMENT_JOIN_TOLERANCE = 1.5;
const DEDUPE_TOLERANCE = 0.25;
const ORTHOGONAL_TOLERANCE = 1;
const MIN_BEND_SEPARATION = 4;

export function joinSegments(segments: Point[][]): Point[] | null {
  if (segments.length === 0) return null;
  if (segments.length === 1) return [...segments[0]];
  const remaining = segments.map((points) => [...points]);
  const path = remaining.shift()!;
  while (remaining.length > 0) {
    const end = path.at(-1)!;
    const start = path[0];
    let matched = false;
    for (let i = 0; i < remaining.length; i++) {
      const seg = remaining[i];
      if (distance(end, seg[0]) < SEGMENT_JOIN_TOLERANCE) {
        path.push(...seg.slice(1));
        remaining.splice(i, 1);
        matched = true;
        break;
      }
      if (distance(end, seg.at(-1)!) < SEGMENT_JOIN_TOLERANCE) {
        path.push(...seg.slice(0, -1).reverse());
        remaining.splice(i, 1);
        matched = true;
        break;
      }
      if (distance(start, seg.at(-1)!) < SEGMENT_JOIN_TOLERANCE) {
        path.unshift(...seg.slice(0, -1));
        remaining.splice(i, 1);
        matched = true;
        break;
      }
      if (distance(start, seg[0]) < SEGMENT_JOIN_TOLERANCE) {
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

export function dedupePoints(points: Point[]): Point[] {
  const result: Point[] = [];
  for (const point of points) {
    const prev = result.at(-1);
    if (!prev || distance(prev, point) > DEDUPE_TOLERANCE) result.push(point);
  }
  return result.length >= 2 ? result : points.slice(0, 2);
}

export function snapOrthogonal(points: Point[]): Point[] | null {
  if (points.length < 2) return null;
  const result: Point[] = [{ ...points[0] }];
  for (let i = 1; i < points.length; i++) {
    const prev = result.at(-1)!;
    const curr = { ...points[i] };
    const dx = Math.abs(curr.x - prev.x);
    const dy = Math.abs(curr.y - prev.y);
    if (dx <= ORTHOGONAL_TOLERANCE && dy <= ORTHOGONAL_TOLERANCE) {
      if (i === points.length - 1 && result.length >= 2) {
        result[result.length - 1] =
          dx <= dy ? { x: prev.x, y: curr.y } : { x: curr.x, y: prev.y };
        if (dx <= dy) curr.x = prev.x;
        else curr.y = prev.y;
        if (distance(result.at(-1)!, curr) > DEDUPE_TOLERANCE)
          result.push(curr);
      }
      continue;
    }
    if (dx <= ORTHOGONAL_TOLERANCE) curr.x = prev.x;
    else if (dy <= ORTHOGONAL_TOLERANCE) curr.y = prev.y;
    else return null;
    result.push(curr);
  }
  const collapsed: Point[] = [result[0]];
  for (let i = 1; i < result.length; i++) {
    const curr = result[i];
    const prev = collapsed.at(-1)!;
    if (distance(prev, curr) <= DEDUPE_TOLERANCE) continue;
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

function lengthenRouteEnd(route: Point[], minLength: number): Point[] {
  const end = route.at(-1)!;
  const corner = route.at(-2)!;
  const dx = end.x - corner.x;
  const dy = end.y - corner.y;
  const stub = Math.hypot(dx, dy);
  const isVertical = Math.abs(dx) < 0.5;
  if (stub >= minLength || !stub || (!isVertical && Math.abs(dy) >= 0.5))
    return route;
  const sign = isVertical ? Math.sign(dy) : Math.sign(dx);
  const along = (point: Point) =>
    isVertical ? (end.y - point.y) * sign : (end.x - point.x) * sign;
  let far = -1;
  for (let i = route.length - 2; i > 0; i--) {
    const from = route[i - 1];
    const to = route[i];
    if (distance(from, to) < minLength) continue;
    const isAlongAxis = isVertical
      ? Math.abs(to.x - from.x) < 0.5
      : Math.abs(to.y - from.y) < 0.5;
    if (isAlongAxis) {
      far = i;
      break;
    }
    if (along(from) >= minLength + MIN_BEND_SEPARATION) {
      far = i - 1;
      break;
    }
  }
  if (far < 0) return route;
  const farAlong = along(route[far]);
  const target = Math.min(minLength, farAlong - MIN_BEND_SEPARATION);
  if (target <= stub) return route;
  const scale = (farAlong - target) / (farAlong - stub);
  return route.map((point, index) => {
    if (index <= far || index === route.length - 1) return point;
    const moved = target + (along(point) - stub) * scale;
    return isVertical
      ? { x: point.x, y: end.y - sign * moved }
      : { x: end.x - sign * moved, y: point.y };
  });
}

export function lengthenRouteEnds(
  route: Point[],
  minLength = DEFAULT_MIN_STUB_LENGTH,
): Point[] {
  if (route.length < 3) return route;
  const endAdjusted = lengthenRouteEnd(route, minLength);
  return lengthenRouteEnd([...endAdjusted].reverse(), minLength).reverse();
}

export function evenOutRoute(
  route: Point[],
  maxRatio = DEFAULT_MAX_SEGMENT_RATIO,
): Point[] {
  if (route.length < 3) return route;
  const points = [...route];
  const maxSplits = route.length * 8;
  for (let splits = 0; splits < maxSplits; splits++) {
    const lengths = points
      .slice(1)
      .map((point, index) => distance(points[index], point));
    const index = lengths.findIndex(
      (length, i) =>
        i > 0 &&
        Math.min(length, lengths[i - 1]) > 1 &&
        Math.max(length, lengths[i - 1]) >
          maxRatio * Math.min(length, lengths[i - 1]),
    );
    if (index === -1) break;
    const isLongAfter = lengths[index] > lengths[index - 1];
    const corner = points[index];
    const far = points[isLongAfter ? index + 1 : index - 1];
    const long = lengths[isLongAfter ? index : index - 1];
    const short = lengths[isLongAfter ? index - 1 : index];
    const t = (2 * short) / long;
    points.splice(isLongAfter ? index + 1 : index, 0, {
      x: corner.x + (far.x - corner.x) * t,
      y: corner.y + (far.y - corner.y) * t,
    });
  }
  return points;
}

export function fixedSegmentsFor(localPoints: [number, number][]) {
  return localPoints.slice(2, -1).map((end, index) => ({
    start: localPoints[index + 1],
    end,
    index: index + 2,
  }));
}
