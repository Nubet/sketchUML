import type { GeometryElement } from "../../elements/geometry.ts";
import type { Point } from "../points.ts";
import type { Shape } from "../shapes.ts";
import type {
  BindableTarget,
  Bounds,
  FamilyRule,
  OrderedEntry,
} from "./types.ts";

export function shapeBounds(shape: Shape): Bounds {
  return {
    left: shape.x,
    right: shape.x + shape.width,
    top: shape.y,
    bottom: shape.y + shape.height,
  };
}

export function distanceToBounds(point: Point, bounds: Bounds): number {
  const dx = Math.max(bounds.left - point.x, 0, point.x - bounds.right);
  const dy = Math.max(bounds.top - point.y, 0, point.y - bounds.bottom);
  return Math.hypot(dx, dy);
}

export function isActorEntity(owner: Element): boolean {
  return (
    owner.matches(".entity") &&
    owner.querySelector("ellipse") !== null &&
    owner.querySelector("rect") === null &&
    owner.querySelector("path") !== null
  );
}

export function shouldReplacePrimary(
  existing: Shape | undefined,
  next: Shape,
): boolean {
  if (!existing) return true;
  if (next.type === "rectangle" && existing.type !== "rectangle") return true;
  if (next.type !== "rectangle" && existing.type === "rectangle") return false;
  return next.width * next.height > existing.width * existing.height;
}

export function collectBindableTargets(
  ordered: OrderedEntry[],
  family: FamilyRule,
): Map<string, BindableTarget> {
  const targets = new Map<string, BindableTarget>();
  for (const entry of ordered) {
    if (!entry.shape) continue;
    const owner = family.classifyOwner(entry.node);
    if (!owner || !family.isBindableEntity(owner)) continue;
    const key = family.ownerKey(owner);
    if (!key) continue;
    const existing = targets.get(key);
    if (shouldReplacePrimary(existing?.shape, entry.shape)) {
      targets.set(key, {
        id: key,
        shape: entry.shape,
        bounds: shapeBounds(entry.shape),
      });
    }
  }
  return targets;
}

export function resolveEdgeBindings(
  edge: Element,
  points: Point[],
  targets: Map<string, BindableTarget>,
  emittedIds: Set<string>,
): { start?: { id: string }; end?: { id: string } } {
  const e1 = edge.getAttribute("data-entity-1");
  const e2 = edge.getAttribute("data-entity-2");
  const first = e1 ? targets.get(e1) : undefined;
  const second = e2 ? targets.get(e2) : undefined;
  let start: { id: string } | undefined;
  let end: { id: string } | undefined;
  if (first && second && first.id === second.id) {
    start = { id: first.id };
    end = { id: first.id };
  } else if (first && second) {
    const normalScore =
      distanceToBounds(points[0], first.bounds) +
      distanceToBounds(points.at(-1)!, second.bounds);
    const reversedScore =
      distanceToBounds(points[0], second.bounds) +
      distanceToBounds(points.at(-1)!, first.bounds);
    if (normalScore <= reversedScore) {
      start = { id: first.id };
      end = { id: second.id };
    } else {
      start = { id: second.id };
      end = { id: first.id };
    }
  } else if (first) {
    if (
      distanceToBounds(points[0], first.bounds) <=
      distanceToBounds(points.at(-1)!, first.bounds)
    )
      start = { id: first.id };
    else end = { id: first.id };
  } else if (second) {
    if (
      distanceToBounds(points[0], second.bounds) <=
      distanceToBounds(points.at(-1)!, second.bounds)
    )
      start = { id: second.id };
    else end = { id: second.id };
  }
  if (start && !emittedIds.has(start.id)) start = undefined;
  if (end && !emittedIds.has(end.id)) end = undefined;
  return { start, end };
}

export function stripDanglingBindings(
  arrows: GeometryElement[],
  assignedShapeIds: Set<string>,
): void {
  for (const arrow of arrows) {
    if (arrow.type !== "arrow") continue;
    const start = arrow.start as { id: string } | undefined;
    const end = arrow.end as { id: string } | undefined;
    if (start && !assignedShapeIds.has(start.id)) delete arrow.start;
    if (end && !assignedShapeIds.has(end.id)) delete arrow.end;
  }
}
