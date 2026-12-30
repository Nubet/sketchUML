import * as engine from "@plantuml/mcp-js/engine.js";
import * as viz from "@viz-js/viz";
import { createLayoutEngine } from "../plantuml/layout.mjs";
let graphviz;
globalThis.Viz = { instance: () => (graphviz ??= viz.instance()) };
const layout = createLayoutEngine(engine);
self.onmessage = async ({ data: { id, source, style } }) => {
  try {
    self.postMessage({ id, svg: await layout(source, style) });
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : String(error),
      code: error?.code,
      line: error?.line,
    });
  }
};
