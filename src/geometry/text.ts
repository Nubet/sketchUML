import type { GeometryText } from "../elements/geometry.ts";
import {
  FONT_FAMILY,
  getFontFamilyString,
  getLineHeight,
  getVerticalOffset,
} from "@excalidraw/common";
import type { RenderConfig } from "../config.ts";
import { transform } from "./points.ts";
import type { Stroke, Shape } from "./shapes.ts";

import { normalizeText } from "../elements/excalidraw.ts";
import { labelIdentity } from "../elements/overrides.ts";
import { crosses, type Box } from "./routing.ts";

function overlaps(a: Box, b: Box) {
  return (
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  );
}

function onSurface(node: SVGTextElement) {
  const owner = node.closest(".entity,.participant");
  if (!owner) return false;
  if (owner.querySelector("rect")) return true;
  if (owner.matches(".participant")) return false;
  return !(owner.querySelector("ellipse") && owner.querySelector("path"));
}
function textScale(node: SVGTextElement, size: number) {
  if (node.closest(".cluster")) return size * 1.25;
  if (node.closest(".link,.message")) return Math.max(14, size * 0.85);
  const entity = node.closest(".entity");
  if (
    entity &&
    node.ownerDocument.documentElement.getAttribute("data-diagram-type") ===
      "CLASS" &&
    entity.querySelector("text") !== node
  )
    return Math.max(14, size * 0.9);
  return size;
}

export function labels(
  doc: Document,
  strokes: Stroke[],
  shapes: Shape[],
  { layout, appearance, style, elementOverrides }: RenderConfig,
  measure: Pick<CanvasRenderingContext2D, "font" | "measureText">,
) {
  const occupied: Box[] = [];
  const occurrences = new Map<string, number>();
  const segments = strokes.flatMap((s) =>
    s.points.slice(1).map((b, i) => ({ a: s.points[i], b, node: s.node })),
  );
  const measuredBoxes: { width: number; height: number }[] = [];
  const textNodes = Array.from(doc.querySelectorAll("text")).filter(
    (node) => !node.closest('defs,[display="none"],[visibility="hidden"]'),
  );
  const elements = textNodes.map((node): GeometryText => {
    const elementKey = labelIdentity(node, occurrences);
    const patch = elementOverrides?.elements[elementKey];
    const matrix = transform(node, layout.scale);
    const text = normalizeText(
      (node.textContent ?? "").replaceAll("\u00a0", " "),
    );
    const sourceSize = Number(node.getAttribute("font-size")) || 14;
    const baseFontSize = style?.hierarchy
      ? textScale(node, appearance.fontSize)
      : sourceSize >= 14
        ? appearance.fontSize
        : appearance.captionSize;
    const fontSize = patch?.fontSize ?? baseFontSize;
    const fontFamily = style?.fontFamily ?? FONT_FAMILY.Excalifont;
    measure.font = fontSize + "px " + getFontFamilyString({ fontFamily });
    const lines = text.split("\n");
    const lineMetrics = lines.map((line) => measure.measureText(line));
    const width = Math.max(...lineMetrics.map((m) => m.width));
    const anchor = node.getAttribute("text-anchor");
    const span =
      Number(node.getAttribute("textLength")) *
        Math.hypot(matrix.a, matrix.b) || width;
    const offset =
      anchor === "middle" ? 0 : anchor === "end" ? -span / 2 : span / 2;
    const angle = Math.atan2(matrix.b, matrix.a);
    const base = matrix.transformPoint({
      x: Number(node.getAttribute("x")),
      y: Number(node.getAttribute("y")),
    });
    const lineHeightPx = getLineHeight(fontFamily) * fontSize;
    const height = lineHeightPx * lines.length;
    const baseline = getVerticalOffset(fontFamily, fontSize, lineHeightPx);
    const cx =
      base.x +
      offset * Math.cos(angle) -
      (height / 2 - baseline) * Math.sin(angle);
    const cy =
      base.y +
      offset * Math.sin(angle) +
      (height / 2 - baseline) * Math.cos(angle);
    const x = cx - width / 2,
      y = cy - height / 2;
    const gap =
      layout.clearance +
      (style?.hierarchy && node.closest(".link,.message") ? 2 : 0);
    const box = {
      left: x - gap,
      right: x + width + gap,
      top: y + baseline - lineMetrics[0].actualBoundingBoxAscent - gap,
      bottom:
        y +
        baseline +
        (lines.length - 1) * lineHeightPx +
        lineMetrics.at(-1)!.actualBoundingBoxDescent +
        gap,
    };
    measuredBoxes.push({ width, height });
    // A created participant is painted over its own lifeline.
    const owner = node
      .closest(".participant-head")
      ?.getAttribute("data-entity-uid");
    const collides = (candidate: Box) =>
      occupied.some((b) => overlaps(b, candidate)) ||
      segments.some(
        ({ a, b, node }) =>
          crosses(candidate, a, b) &&
          !(
            owner &&
            node
              .closest(".participant-lifeline")
              ?.getAttribute("data-entity-uid") === owner
          ),
      ) ||
      shapes.some((s) => {
        const bounds = {
          left: s.x,
          right: s.x + s.width,
          top: s.y,
          bottom: s.y + s.height,
        };
        return (
          overlaps(candidate, bounds) &&
          !(
            candidate.left >= bounds.left &&
            candidate.right <= bounds.right &&
            candidate.top >= bounds.top &&
            candidate.bottom <= bounds.bottom
          )
        );
      });
    const position = angle ? box : place(box, collides, fontSize);
    occupied.push(position);
    return {
      type: "text",
      customData: {
        elementKey,
        baseFontSize,
        baseColor:
          appearance.surfaceInk && onSurface(node)
            ? appearance.surfaceInk
            : appearance.ink,
      },
      fontFamily,
      x: x + position.left - box.left,
      y: y + position.top - box.top,
      width,
      height,
      text,
      fontSize,
      angle,
      // Actors and database participants have captions outside the symbol.
      strokeColor:
        patch?.color ??
        (appearance.surfaceInk && onSurface(node)
          ? appearance.surfaceInk
          : appearance.ink),
    };
  });
  return { elements, occupied, nodes: textNodes, metrics: measuredBoxes };
}

// A long message may span several participants. Break only dashed vertical
// lifelines under the measured glyphs, leaving message endpoints intact.
export function clearLifelines(strokes: Stroke[], boxes: Box[]) {
  return strokes.flatMap((stroke) => {
    const [a, b] = stroke.points;
    if (
      !stroke.dashed ||
      stroke.points.length !== 2 ||
      a.x !== b.x ||
      !stroke.node.closest(".participant-lifeline")
    )
      return [stroke];
    let start = Math.min(a.y, b.y);
    const end = Math.max(a.y, b.y);
    const parts: Stroke[] = [];
    const append = (bottom: number) => {
      if (bottom > start)
        parts.push({
          ...stroke,
          points: [
            { x: a.x, y: start },
            { x: a.x, y: bottom },
          ],
        });
    };
    for (const box of boxes
      .filter(
        (box) =>
          box.left < a.x &&
          box.right > a.x &&
          box.top < end &&
          box.bottom > start,
      )
      .sort((a, b) => a.top - b.top)) {
      append(box.top);
      start = Math.max(start, box.bottom);
    }
    append(end);
    return parts;
  });
}

// Keep captions close to their original anchor. A guard may need to
// move past an activation bar, while a multiplicity needs only a few px.
function place(box: Box, collides: (candidate: Box) => boolean, size: number) {
  if (!collides(box)) return box;
  for (let step = 1; step <= size * 5; step++) {
    for (const [dx, dy] of [
      [0, -step],
      [0, step],
      [step, 0],
      [-step, 0],
    ]) {
      if (Math.abs(dy) > size / 2) continue;
      const candidate = {
        left: box.left + dx,
        right: box.right + dx,
        top: box.top + dy,
        bottom: box.bottom + dy,
      };
      if (!collides(candidate)) return candidate;
    }
  }
  return box;
}
