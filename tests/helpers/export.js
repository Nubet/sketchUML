import {
  Fonts,
  FONT_FAMILY,
  convertToExcalidrawElements,
  exportScene,
  getCommonBounds,
} from "@excalidraw/excalidraw";
import { parseMermaidToExcalidraw } from "@excalidraw/mermaid-to-excalidraw";
import { adapt } from "../../src/geometry/svg.ts";
import { excalidrawPreset, seedSequence } from "../../src/config.ts";

export async function prepareScene({
  svg,
  mermaid,
  preset = excalidrawPreset,
}) {
  const fontFamily = preset.style?.fontFamily ?? FONT_FAMILY.Excalifont;
  const name = Object.keys(FONT_FAMILY).find(
    (k) => FONT_FAMILY[k] === fontFamily,
  );
  await Fonts.loadElementsFonts([
    {
      type: "text",
      fontFamily,
      originalText: mermaid ?? svg,
    },
  ]);
  if (
    ![...document.fonts].some(
      (f) => f.family.includes(name) && f.status === "loaded",
    )
  )
    throw Error("Missing font: " + name);
  return mermaid
    ? (await parseMermaidToExcalidraw(mermaid)).elements
    : adapt(svg, preset, {
        parseSvg: (source) =>
          new DOMParser().parseFromString(source, "image/svg+xml"),
        measure: document.createElement("canvas").getContext("2d"),
      });
}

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

export async function render(input) {
  const { preset = excalidrawPreset } = input;
  const skeletons = await prepareScene(input);
  const elements = convertToExcalidrawElements(skeletons).map((element, i) => ({
    ...element,
    seed: seedSequence.start + i * seedSequence.step,
  }));
  const data = { elements, files: {} };
  const { padding, background, pngScale } = preset.export;
  if (input.maxPixels) {
    const [left, top, right, bottom] = getCommonBounds(elements);
    const width = (right - left + 2 * padding) * pngScale;
    const height = (bottom - top + 2 * padding) * pngScale;
    if (!(
      width > 0 &&
      height > 0 &&
      width <= 12000 &&
      height <= 12000 &&
      width * height <= input.maxPixels
    ))
      throw Error("Image exceeds export limits");
  }
  const config = {
    theme: preset.style?.semantic ? "light" : preset.style?.theme,
    padding,
    canvasBackgroundColor: background,
    ...packageFrame(elements, preset),
  };
  const vector = await exportScene({ type: "svg", data, config });
  const blob = await exportScene({
    type: "png",
    data,
    config: { ...config, scale: pngScale },
  });
  const png = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.readAsDataURL(blob);
  });
  if (
    vector.querySelector("image") ||
    !vector.querySelector("path") ||
    !vector.outerHTML.includes("base64,")
  )
    throw Error("Expected vector paths and embedded font");
  // Bound labels use random mask IDs even when stroke seeds are fixed.
  const masks = new Map();
  const xml = new XMLSerializer().serializeToString(vector);
  const stable = xml.replace(/mask-[\w-]+(?=[")])/g, (id) => {
    if (!masks.has(id)) masks.set(id, "mask-" + masks.size);
    return masks.get(id);
  });
  return {
    svg: stable,
    png,
    svgSize: {
      width: Number(vector.getAttribute("width")),
      height: Number(vector.getAttribute("height")),
    },
  };
}
