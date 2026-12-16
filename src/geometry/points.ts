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
  const result = new Matrix(scale, 0, 0, scale, 0, 0);
  const parents: SVGElement[] = [];
  for (
    let parent: SVGElement | null = node;
    parent;
    parent = parent.parentElement as SVGElement | null
  )
    parents.unshift(parent);
  for (const parent of parents) {
    for (const match of (parent.getAttribute("transform") ?? "").matchAll(
      /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]+)\)/g,
    )) {
      const v = match[2]
        .trim()
        .split(/[\s,]+/)
        .map((value) => Math.fround(Number(value)));
      const radians = (v[0] * Math.PI) / 180;
      const operation = match[1];
      if (operation === "matrix")
        result.multiply(
          new Matrix(
            ...(v as [number, number, number, number, number, number]),
          ),
        );
      else if (operation === "translate")
        result.multiply(new Matrix(1, 0, 0, 1, v[0], v[1] ?? 0));
      else if (operation === "scale")
        result.multiply(new Matrix(v[0], 0, 0, v[1] ?? v[0], 0, 0));
      else if (operation === "rotate") {
        const x = v[1] ?? 0,
          y = v[2] ?? 0;
        result.multiply(new Matrix(1, 0, 0, 1, x, y));
        result.multiply(
          new Matrix(
            Math.cos(radians),
            Math.sin(radians),
            -Math.sin(radians),
            Math.cos(radians),
            0,
            0,
          ),
        );
        result.multiply(new Matrix(1, 0, 0, 1, -x, -y));
      } else
        result.multiply(
          new Matrix(
            1,
            operation === "skewY" ? Math.tan(radians) : 0,
            operation === "skewX" ? Math.tan(radians) : 0,
            1,
            0,
            0,
          ),
        );
    }
  }
  return result;
}

export class Matrix {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  constructor(a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) {
    this.a = a;
    this.b = b;
    this.c = c;
    this.d = d;
    this.e = e;
    this.f = f;
  }
  multiply(m: Matrix) {
    const { a, b, c, d, e, f } = this;
    this.a = a * m.a + c * m.b;
    this.b = b * m.a + d * m.b;
    this.c = a * m.c + c * m.d;
    this.d = b * m.c + d * m.d;
    this.e = a * m.e + c * m.f + e;
    this.f = b * m.e + d * m.f + f;
    return this;
  }
  transformPoint({ x, y }: Point): Point {
    return {
      x: this.a * x + this.c * y + this.e,
      y: this.b * x + this.d * y + this.f,
    };
  }
}
