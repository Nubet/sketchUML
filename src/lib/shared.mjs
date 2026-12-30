import { createParser } from "../api.ts";
import { SketchUMLError } from "../options.ts";
import { createLayoutEngine } from "../plantuml/layout.mjs";
import { withAbort } from "../runtime/abort.ts";

// PlantUML's engine requires this global bridge to Graphviz.
export function installGraphviz(viz) {
  if (globalThis.Viz !== undefined) {
    if (typeof globalThis.Viz?.instance !== "function") {
      throw new SketchUMLError(
        "RENDER_ERROR",
        "globalThis.Viz is incompatible: expected an instance() function.",
      );
    }
    return;
  }
  let graphviz;
  globalThis.Viz = {
    instance: () =>
      (graphviz ??= Promise.resolve()
        .then(() => viz.instance())
        .catch((error) => {
          graphviz = undefined;
          throw error;
        })),
  };
}

export function createLibraryParser(
  createEnvironment,
  run = (operation) => operation(),
) {
  let initialized;
  async function initialize() {
    const environment = createEnvironment();
    const [engine, viz] = await Promise.all([
      import("@plantuml/mcp-js/engine.js"),
      import("@viz-js/viz"),
    ]);
    installGraphviz(viz);
    return createParser({ ...environment, layout: createLayoutEngine(engine) });
  }
  return async function parsePlantUMLToExcalidraw(source, options) {
    options?.signal?.throwIfAborted();
    const parse = await withAbort(
      (initialized ??= run(initialize).catch((error) => {
        initialized = undefined;
        throw error;
      })),
      options?.signal,
    );
    return run(() => parse(source, options));
  };
}
