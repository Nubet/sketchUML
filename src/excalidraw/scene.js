import {
  convertToExcalidrawElements,
  exportScene,
  getCommonBounds,
} from "@excalidraw/excalidraw";
import { adapt } from "../geometry/svg.ts";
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
  const labels = elements
    .filter((e) => e.type === "text")
    .map((e) => ({
      id: e.customData.elementKey,
      text: e.text,
      color: e.strokeColor,
      fontSize: e.fontSize,
      baseFontSize: e.customData.baseFontSize,
      baseColor: e.customData.baseColor,
    }));
  const warnings = Object.keys(input.overrides?.elements ?? {})
    .filter((id) => !labels.some((e) => e.id === id))
    .map((id) => ({
      code: "UNMATCHED_OVERRIDE",
      severity: "warning",
      message: "Unmatched text override: " + id,
      elementId: id,
    }));
  if (elements.length === 0)
    warnings.push({
      code: "EMPTY_DIAGRAM",
      severity: "warning",
      message: "Diagram has no visible elements.",
    });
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
  const scale = type === "png" ? input.scale : 1;
  const width = (right - left + 2 * padding) * scale,
    height = (bottom - top + 2 * padding) * scale;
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
