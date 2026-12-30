import { createCanvas } from "@napi-rs/canvas";
import { DOMParser } from "linkedom";
import { withPendingWork } from "../runtime/pending-work.mjs";
import { createLibraryParser } from "./shared.mjs";

export const parsePlantUMLToExcalidraw = createLibraryParser(() => {
  const parser = new DOMParser();
  return {
    parseSvg: (svg) => parser.parseFromString(svg, "image/svg+xml"),
    measure: createCanvas(1, 1).getContext("2d"),
  };
}, withPendingWork);

export { createParser } from "../api.ts";
export { resolveStyle, SketchUMLError, styleChoices } from "../options.ts";
