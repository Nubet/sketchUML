import { withAbort } from "../runtime/abort.ts";
import { createParser } from "../api.ts";
import { resolveStyle, SketchUMLError, styleChoices } from "../options.ts";
import { createLayoutEngine } from "../plantuml/layout.mjs";

let initialized;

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

async function initParser() {
  if (typeof DOMParser === "undefined") {
    throw new SketchUMLError(
      "RENDER_ERROR",
      "DOMParser is unavailable in this environment.",
    );
  }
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
  const measure = getMeasureContext();
  return createParser({
    layout: createLayoutEngine(engine),
    parseSvg: (svg) => domParser.parseFromString(svg, "image/svg+xml"),
    measure,
  });
}

export async function parsePlantUMLToExcalidraw(source, options) {
  options?.signal?.throwIfAborted();
  const parse = await withAbort(
    (initialized ??= initParser().catch((error) => {
      initialized = undefined;
      throw error;
    })),
    options?.signal,
  );
  return parse(source, options);
}

export { createParser, resolveStyle, SketchUMLError, styleChoices };
