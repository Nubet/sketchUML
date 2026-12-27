import type { RenderConfig } from "../config.ts";
import { transform, distance, type Point } from "./points.ts";
import { subpaths } from "./paths.ts";

export interface MarkerMeta {
  kind: "triangle" | "diamond" | "open" | "message";
  tip: Point;
  hollow: boolean;
}
export interface Stroke {
  node: SVGElement;
  points: Point[];
  fill: string;
  dashed: boolean;
  marker?: boolean;
  markerMeta?: MarkerMeta;
}
export interface Shape {
  node: SVGElement;
  activation: boolean;
  type: "ellipse" | "rectangle";
  x: number;
  y: number;
  width: number;
  height: number;
  backgroundColor: string;
}

export function isControlFill(node: SVGElement) {
  return /^#(181818|000|000000|222|222222|555|555555)$/i.test(
    node.getAttribute("fill") ?? node.style.fill,
  );
}
export function readGeometry(
  doc: Document,
  { layout, appearance }: RenderConfig,
) {
  const strokes: Stroke[] = [],
    shapes: Shape[] = [];
  const boundaries = new Map<string, Point[]>();
  for (const node of doc.querySelectorAll<SVGElement>(
    "rect,circle,ellipse,path,line,polyline,polygon",
  )) {
    if (
      node.closest('defs,[display="none"],[visibility="hidden"]') ||
      node.getAttribute("fill-opacity") === "0"
    )
      continue;
    const matrix = transform(node, layout.scale);
    const point = (x: number, y: number) => matrix.transformPoint({ x, y });
    const n = (name: string) => Number(node.getAttribute(name));
    const fill = node.getAttribute("fill") ?? node.style.fill;
    // PlantUML emits an activation in a sibling group after the lifeline.
    const activation =
      node.localName === "rect" &&
      doc.documentElement.getAttribute("data-diagram-type") === "SEQUENCE" &&
      (node.closest(".participant-lifeline") !== null ||
        (node.parentElement?.previousElementSibling?.matches(
          ".participant-lifeline",
        ) === true &&
          node.parentElement.querySelector("title")?.textContent === ""));
    const color =
      !fill || fill === "none"
        ? "transparent"
        : activation
          ? appearance.activation
          : // PlantUML uses dark greys for pseudostates and fork/join bars.
            isControlFill(node)
            ? appearance.ink
            : appearance.paper;
    const dash =
      node.style.strokeDasharray || node.getAttribute("stroke-dasharray");
    const add = (points: Point[], background = "transparent") =>
      strokes.push({
        node,
        points,
        fill: background,
        dashed: Boolean(dash && dash !== "none"),
      });
    const entity = node.closest(".entity");
    if (node.localName === "path") {
      const paths = subpaths(
        node.getAttribute("d") ?? "",
        matrix,
        layout.curveTolerance,
      );
      if (entity && entity.querySelector("ellipse") && paths.length === 4)
        boundaries.set(entity.id, paths[0]);
      for (const path of paths) {
        if (
          color !== "transparent" &&
          distance(path[0], path[path.length - 1]) > 0.001
        )
          path.push(path[0]);
        add(path, color);
      }
    } else if (node.localName === "line")
      add([point(n("x1"), n("y1")), point(n("x2"), n("y2"))]);
    else if (node.localName === "polygon" || node.localName === "polyline") {
      const points = (node.getAttribute("points") ?? "")
        .trim()
        .split(/[\s,]+/)
        .map((value) => Math.fround(Number(value)))
        .reduce<{ x: number; y: number }[]>((out, n, i, values) => {
          if (i % 2 === 0) out.push(point(n, values[i + 1]));
          return out;
        }, []);
      if (points.length < 2) continue;
      if (
        node.localName === "polygon" &&
        distance(points[0], points[points.length - 1]) > 0.001
      )
        points.push(points[0]);
      add(points, color);
    } else {
      const box = node.localName === "rect";
      const rx = box ? n("width") / 2 : n("r") || n("rx"),
        ry = box ? n("height") / 2 : n("r") || n("ry");
      const cx = box ? n("x") + rx : n("cx"),
        cy = box ? n("y") + ry : n("cy");
      const outline = box
        ? [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([u, v]) => point(cx + rx * u, cy + ry * v))
        : Array.from({ length: 96 }, (_, i) =>
            point(
              cx + rx * Math.cos((i * Math.PI) / 48),
              cy + ry * Math.sin((i * Math.PI) / 48),
            ),
          );
      outline.push(outline[0]);
      if (entity && !boundaries.has(entity.id))
        boundaries.set(entity.id, outline);
      if (matrix.b || matrix.c) {
        add(outline, color);
        continue;
      }
      const center = point(cx, cy),
        w = Math.abs(matrix.a * rx),
        h = Math.abs(matrix.d * ry);
      shapes.push({
        node,
        activation,
        type: box ? "rectangle" : "ellipse",
        x: center.x - w,
        y: center.y - h,
        width: 2 * w,
        height: 2 * h,
        backgroundColor: color,
      });
    }
  }
  return { shapes, strokes, boundaries };
}
