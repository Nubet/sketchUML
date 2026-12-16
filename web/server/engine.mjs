import { layoutDiagram, exportDiagram } from "../../src/diagram.mjs";
import { openRenderer } from "../../src/excalidraw/browser.mjs";
import { layoutOptions } from "../../src/plantuml/render.mjs";
let layout;

let renderer;
process.on("disconnect", async () => {
  await renderer?.close();
  process.exit();
});
process.on("message", async (input) => {
  const start = performance.now();
  try {
    const options = layoutOptions(input.style);
    const key = JSON.stringify(options);
    const reused = layout?.source === input.source && layout.key === key;
    const svg = reused
      ? layout.svg
      : await layoutDiagram(input.source, options);
    layout = { key, source: input.source, svg };
    renderer ??= await openRenderer();
    const result = await exportDiagram(renderer, svg, input);
    process.send({
      ...result,
      reused,
      ms: Math.round(performance.now() - start),
    });
  } catch (e) {
    if (e.line) process.send({ error: e.message, line: e.line });
    else
      process.send({
        error:
          "Unable to render. Check the syntax, diagram size or export scale.",
      });
  }
});
