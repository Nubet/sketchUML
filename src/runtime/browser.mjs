import { Fonts, FONT_FAMILY } from "@excalidraw/excalidraw";
import { createPipeline } from "../pipeline.mjs";
import { createScene, exportDiagramScene } from "../excalidraw/scene.js";

globalThis.EXCALIDRAW_ASSET_PATH = "/renderer/";
let worker;
let nextId = 0;
const pending = new Map();
function layout(source, style) {
  worker ??= new Worker("/renderer/layout-worker.js", { type: "module" });
  worker.onmessage = ({ data }) => {
    const request = pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if (data.error)
      request.reject(
        Object.assign(Error(data.error), { code: data.code, line: data.line }),
      );
    else request.resolve(data.svg);
  };
  worker.onerror = () => {
    for (const request of pending.values())
      request.reject(Error("Layout worker stopped. Try a smaller diagram."));
    pending.clear();
    worker.terminate();
    worker = undefined;
  };
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, source, style });
  });
}
const geometry = {
  parseSvg: (svg) => new DOMParser().parseFromString(svg, "image/svg+xml"),
  measure: document.createElement("canvas").getContext("2d"),
};
const pipeline = createPipeline({
  layout,
  async scene(svg, input) {
    const fontFamily = input.style.fontFamily ?? FONT_FAMILY.Excalifont;
    await Fonts.loadElementsFonts([
      {
        type: "text",
        fontFamily,
        originalText: svg,
      },
    ]);
    const name = Object.keys(FONT_FAMILY).find(
      (key) => FONT_FAMILY[key] === fontFamily,
    );
    if (
      ![...document.fonts].some(
        (font) => font.family.includes(name) && font.status === "loaded",
      )
    )
      throw Error("Missing font: " + name);
    return createScene(svg, input, geometry);
  },
  exportScene: (scene, input, format) =>
    exportDiagramScene(scene, input, format),
});
export async function render(input, signal) {
  const start = performance.now();
  const { scene, reused } = await pipeline.prepare(input, signal);
  const svg = await pipeline.export(scene, input, "svg");
  signal?.throwIfAborted();
  return {
    svg,
    labels: scene.labels,
    warnings: scene.warnings,
    reused,
    ms: Math.round(performance.now() - start),
    export: async (format) =>
      format === "svg"
        ? new Blob([svg], { type: "image/svg+xml" })
        : format === "excalidraw"
          ? new Blob([await pipeline.export(scene, input, format)], {
              type: "application/json",
            })
          : pipeline.export(scene, input, "png"),
  };
}
