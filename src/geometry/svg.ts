import type {
  GeometryLine,
  GeometryElement,
  GeometryShape,
} from "../elements/geometry.ts";
import { pigment } from "../visual.ts";
import { semanticPaint } from "./paint.ts";
import { ROUNDNESS, ROUGHNESS } from "@excalidraw/common";
import type { RenderConfig } from "../config.ts";
import {
  readGeometry,
  isControlFill,
  type Shape,
  type Stroke,
} from "./shapes.ts";
import { connect } from "./relations.ts";
import { simplifyRoutes } from "./routing.ts";
import { labels, clearLifelines } from "./text.ts";
import { curveKnots } from "./curve.ts";
import { transform } from "./points.ts";
import { toEditableElements, type OrderedEntry } from "./editable/index.ts";

function line(
  { node, points, fill, dashed, marker }: Stroke,
  { appearance: style, layout }: RenderConfig,
): GeometryLine {
  const knots =
    style.roughness === ROUGHNESS.cartoonist &&
    !marker &&
    fill === "transparent" &&
    node.localName === "path" &&
    node.closest(".link")
      ? curveKnots(
          node.getAttribute("d") ?? "",
          transform(node, layout.scale),
          points,
          layout.curveTolerance,
        )
      : undefined;
  const { x, y } = points[0];
  const detail = node.localName === "line" && !node.closest(".message");
  const packageOutline =
    node.matches(".cluster path") &&
    node.ownerDocument.documentElement.getAttribute("data-diagram-type") ===
      "CLASS";
  return {
    type: "line",
    x,
    y,
    points: (knots ?? points).map((p) => [p.x - x, p.y - y]),
    strokeStyle: dashed ? "dashed" : "solid",
    strokeColor: style.ink,
    strokeWidth: detail ? style.detail : style.stroke,
    roundness: knots ? { type: ROUNDNESS.PROPORTIONAL_RADIUS } : null,
    ...(packageOutline ? { customData: { packageOutline: true } } : {}),
    roughness: marker
      ? style.markerRoughness
      : style.roughness * (packageOutline ? 1.65 : 1),
    backgroundColor: fill,
    fillStyle: "solid",
  };
}

export type GeometryEnvironment = {
  parseSvg: (svg: string) => Document;
  measure: Pick<CanvasRenderingContext2D, "font" | "measureText">;
};
export function adapt(
  svg: string,
  preset: RenderConfig,
  environment: GeometryEnvironment,
): GeometryElement[] {
  const doc = environment.parseSvg(svg);
  if (
    doc.querySelector(
      "parsererror,image,use,foreignObject,script,clipPath,mask",
    )
  )
    throw Error("Unsupported SVG geometry");
  const { appearance } = preset;
  const { strokes, shapes, boundaries } = readGeometry(doc, preset);
  connect(strokes, boundaries, shapes, appearance);
  // Style only node surfaces. Relationship paths, badges, activations,
  // control nodes, dividers and fragment outlines carry UML notation.
  function surface(shape: Shape): Partial<Omit<GeometryShape, "type">> {
    const { style } = preset;
    const { node, activation, type, backgroundColor } = shape;
    if (
      !style ||
      activation ||
      isControlFill(node) ||
      backgroundColor !== appearance.paper ||
      node.closest(".message,.link,.participant-lifeline") ||
      node.style.strokeDasharray ||
      node.getAttribute("stroke-dasharray") ||
      (type === "ellipse" &&
        (!node.closest(".entity") ||
          node.parentElement?.querySelector("rect,path")))
    )
      return {};
    return {
      backgroundColor: pigment(style, style.backgroundColor, style.strokeColor),
      fillStyle: style.fillStyle,
      strokeStyle: style.strokeStyle,
      ...(type === "rectangle" &&
      Number(node.getAttribute("rx")) < 10 &&
      style.edges === "round"
        ? { roundness: { type: ROUNDNESS.ADAPTIVE_RADIUS } }
        : {}),
    };
  }
  const paint = semanticPaint(doc, preset);
  const {
    elements,
    occupied,
    nodes: textNodes,
    metrics: textMetrics,
  } = labels(doc, strokes, shapes, preset, environment.measure);
  if (preset.style?.routing === "auto")
    simplifyRoutes(strokes, shapes, occupied, preset.layout.clearance);
  const visibleStrokes = preset.style?.hierarchy
    ? clearLifelines(strokes, occupied)
    : strokes;
  const ordered: OrderedEntry[] = [
    ...shapes.map((shape): OrderedEntry => {
      const { node, activation, ...rest } = shape;
      return {
        node,
        shape,
        element: {
          ...rest,
          roundness:
            shape.type === "rectangle" && Number(node.getAttribute("rx")) >= 10
              ? {
                  type: 3,
                  value: Number(node.getAttribute("rx")) * preset.layout.scale,
                }
              : null,
          strokeWidth: appearance.stroke,
          roughness:
            appearance.roughness *
            (shape.type === "ellipse" && shape.width > shape.height * 1.5
              ? 0.52
              : 1),
          strokeColor: appearance.ink,
          ...surface({ node, activation, ...rest }),
          ...paint(node, shape.backgroundColor),
        },
      };
    }),
    ...visibleStrokes.map((stroke) => ({
      node: stroke.node,
      stroke,
      element: {
        ...line(stroke, preset),
        ...paint(stroke.node, stroke.fill, stroke.marker),
      },
    })),
  ];
  ordered.sort((a, b) =>
    a.node === b.node ? 0 : a.node.compareDocumentPosition(b.node) & 4 ? -1 : 1,
  );
  const result =
    preset.mode === "editable"
      ? toEditableElements(
          ordered,
          elements.map((element, index) => ({
            node: textNodes[index],
            element,
            width: textMetrics[index].width,
            height: textMetrics[index].height,
          })),
          preset,
        )
      : [...ordered.map((entry) => entry.element), ...elements];
  return result.map((element) =>
    preset.style ? { opacity: preset.style.opacity, ...element } : element,
  );
}
