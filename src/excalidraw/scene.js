import {
  convertToExcalidrawElements,
  exportScene,
  getCommonBounds,
} from "@excalidraw/excalidraw";
import { adapt } from "../geometry/svg.ts";
import { collectMetadata } from "../elements/metadata.ts";
import { validateOverrides } from "../elements/overrides.ts";
import { seedSequence } from "../config.ts";
import { renderConfig } from "../styles.ts";
// Package outlines define the outer frame. Measure it with the base stroke
// so stronger bowing uses the existing padding without shifting every label.
function packageFrame(elements, preset) {
  if (
    !elements.some((e) => e.customData?.packageOutline) ||
    preset.export.padding < 4
  )
    return {};
  const [x, y, right, bottom] = getCommonBounds(
    elements.map((e) =>
      e.customData?.packageOutline
        ? { ...e, roughness: preset.appearance.roughness }
        : e,
    ),
  );
  return { x, y, width: right - x, height: bottom - y, fit: "none" };
}

export function createScene(svg, input, environment) {
  const preset = renderConfig(input.style, 1, input.transparent);
  if (input.style.semantic) preset.sourceLines = input.source.split(/\r?\n/);
  if (input.overrides) {
    validateOverrides(input.overrides);
    preset.elementOverrides = input.overrides;
  }
  const skeletons = adapt(svg, preset, environment);
  const elements = convertToExcalidrawElements(skeletons).map((element, i) => ({
    ...element,
    seed: seedSequence.start + i * seedSequence.step,
  }));
  const { labels, warnings } = collectMetadata(elements, input.overrides);
  return { labels, warnings, data: { elements, files: {} }, preset };
}
export async function exportDiagramScene(scene, input, type, environment) {
  const { data, preset } = scene;
  if (type === "excalidraw")
    return JSON.stringify({
      type: "excalidraw",
      version: 2,
      source: "SketchUML",
      elements: data.elements,
      appState: {
        viewBackgroundColor: preset.export.background || "#ffffff",
        theme: input.style.semantic ? "light" : input.style.theme,
      },
      files: data.files,
    });
  const { padding } = preset.export;
  const [left, top, right, bottom] = getCommonBounds(data.elements);
  const unscaledWidth = right - left + 2 * padding;
  const unscaledHeight = bottom - top + 2 * padding;
  let scale = type === "png" ? input.scale : 1;
  let width = unscaledWidth * scale;
  let height = unscaledHeight * scale;
  if (type === "png" && unscaledWidth > 0 && unscaledHeight > 0) {
    if (input.maxWidth !== undefined && width > input.maxWidth) {
      scale = input.maxWidth / unscaledWidth;
      width = input.maxWidth;
      height = unscaledHeight * scale;
    }
    if (input.maxHeight !== undefined && height > input.maxHeight) {
      scale = input.maxHeight / unscaledHeight;
      height = input.maxHeight;
      width = unscaledWidth * scale;
    }
    if (input.maxWidth !== undefined && width > input.maxWidth)
      width = input.maxWidth;
  }
  if (!(
    width > 0 &&
    height > 0 &&
    width <= 12000 &&
    height <= 12000 &&
    width * height <= 16000000
  ))
    throw Error("Image exceeds export limits");
  const output = renderConfig(input.style, input.scale, input.transparent);
  const config = {
    theme: input.style.semantic ? "light" : input.style.theme,
    padding,
    canvasBackgroundColor: output.export.background,
    ...packageFrame(data.elements, preset),
    scale,
    environment,
  };
  const result = await exportScene({ type, data, config });
  if (type === "png") {
    if (result.size > 12000000)
      throw Error(
        "Export exceeds limits. Reduce the scale or split the diagram.",
      );
    return result;
  }
  if (new TextEncoder().encode(result.outerHTML).length > 12000000)
    throw Error("Export exceeds limits. Split the diagram.");
  const masks = new Map();
  return result.outerHTML.replace(/mask-[\w-]+(?=[")])/g, (id) => {
    if (!masks.has(id)) masks.set(id, "mask-" + masks.size);
    return masks.get(id);
  });
}
