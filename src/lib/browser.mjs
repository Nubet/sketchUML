import { SketchUMLError } from "../options.ts";
import { createLibraryParser } from "./shared.mjs";

function getMeasureContext() {
  if (typeof document !== "undefined") {
    const context = document.createElement("canvas").getContext("2d");
    if (context) return context;
  }
  if (typeof OffscreenCanvas !== "undefined") {
    const context = new OffscreenCanvas(1, 1).getContext("2d");
    if (context) return context;
  }
  throw new SketchUMLError(
    "RENDER_ERROR",
    "Canvas 2D context is unavailable for text measurement.",
  );
}

export const parsePlantUMLToExcalidraw = createLibraryParser(() => {
  if (typeof DOMParser === "undefined") {
    throw new SketchUMLError(
      "RENDER_ERROR",
      "DOMParser is unavailable in this environment.",
    );
  }
  const parser = new DOMParser();
  return {
    parseSvg: (svg) => parser.parseFromString(svg, "image/svg+xml"),
    measure: getMeasureContext(),
  };
});
export { createParser } from "../api.ts";
export { resolveStyle, SketchUMLError, styleChoices } from "../options.ts";
