import { preparePlantUml, plantUml } from "../../src/plantuml/render.mjs";
import { openRenderer } from "../../src/excalidraw/browser.mjs";
import { renderConfig } from "../../src/styles.ts";
let layout;

let renderer;
process.on("disconnect", async () => {
  await renderer?.close();
  process.exit();
});
process.on("message", async (input) => {
  const start = performance.now();
  try {
    if (!renderer) {
      await preparePlantUml();
      renderer = await openRenderer();
    }
    const reused = layout?.source === input.source;
    const svg = reused
      ? layout.svg
      : plantUml(input.source, "svg").toString("utf8");
    if (
      svg.length > 1000000 ||
      (svg.match(/<(?:text|rect|path|polygon|line|ellipse)\b/g) ?? []).length >
        1500
    )
      throw Error();
    layout = { source: input.source, svg };
    const preset = renderConfig(input.style, input.scale, input.transparent);
    const result = await renderer.render({ svg, preset, maxPixels: 16000000 });
    if (Buffer.byteLength(result.svg) + result.png.length > 12000000)
      throw Error();
    process.send({
      ...result,
      reused,
      ms: Math.round(performance.now() - start),
    });
  } catch (e) {
    const line = Number(
      /Error line (\d+)/i.exec(e.stderr?.toString() ?? "")?.[1],
    );
    if (line)
      process.send({
        error: "PlantUML syntax error. Check line " + line + ".",
        line,
      });
    else
      process.send({
        error:
          "Unable to render. Check the syntax, diagram size or export scale.",
      });
  }
});
