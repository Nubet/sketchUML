import { withAbort } from "../runtime/abort.ts";
import { createCanvas } from "@napi-rs/canvas";
import { DOMParser } from "linkedom";
import { createParser } from "../api.ts";
import { resolveStyle, SketchUMLError, styleChoices } from "../options.ts";
import { createLayoutEngine } from "../plantuml/layout.mjs";
import { withPendingWork } from "../runtime/pending-work.mjs";

let initialized;

async function initParser() {
  const [engine, viz] = await Promise.all([
    import("@plantuml/mcp-js/engine.js"),
    import("@viz-js/viz"),
  ]);
  let graphviz;
  globalThis.Viz ??= {
    instance: () =>
      (graphviz ??= viz.instance().catch((error) => {
        graphviz = undefined;
        throw error;
      })),
  };
  const domParser = new DOMParser();
  const measure = createCanvas(1, 1).getContext("2d");
  return createParser({
    layout: createLayoutEngine(engine),
    parseSvg: (svg) => domParser.parseFromString(svg, "image/svg+xml"),
    measure,
  });
}

export async function parsePlantUMLToExcalidraw(source, options) {
  options?.signal?.throwIfAborted();
  const parse = await withAbort(
    (initialized ??= withPendingWork(initParser).catch((error) => {
      initialized = undefined;
      throw error;
    })),
    options?.signal,
  );
  return withPendingWork(() => parse(source, options));
}

export { createParser, resolveStyle, SketchUMLError, styleChoices };
