export type Point = { x: number; y: number };
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const along = (a: Point, b: Point, t: number) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
export const midpoint = (a: Point, b: Point) => along(a, b, 0.5);
export function projection(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1);
  return along(a, b, Math.max(0, Math.min(1, t)));
}

export function transform(node: SVGElement, scale: number) {
  const result = new DOMMatrix().scale(scale);
  const parents: SVGElement[] = [];
  for (
    let parent: SVGElement | null = node;
    parent;
    parent =
      parent.parentElement instanceof SVGElement ? parent.parentElement : null
  )
    parents.unshift(parent);
  for (const parent of parents) {
    if (!(parent instanceof SVGGraphicsElement)) continue;
    for (const item of parent.transform.baseVal)
      result.multiplySelf(item.matrix);
  }
  return result;
}
