import { build } from "esbuild";
import { createCanvas, Path2D, Image } from "@napi-rs/canvas";
import { parseHTML } from "linkedom";
await build({
  stdin: {
    contents:
      'export {exportScene,convertToExcalidrawElements,Fonts} from "@excalidraw/excalidraw";',
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: ".cache/excalidraw-node.mjs",
  loader: { ".css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' },
});
const { document, Element, HTMLElement } = parseHTML(
  "<!doctype html><html><body></body></html>",
);
Object.assign(globalThis, {
  Element,
  HTMLElement,
  window: { devicePixelRatio: 1 },
});
const { exportScene, convertToExcalidrawElements } =
  await import("../.cache/excalidraw-node.mjs");
const data = {
  elements: convertToExcalidrawElements([
    { type: "rectangle", x: 0, y: 0, width: 100, height: 100 },
  ]),
  files: {},
};
const environment = {
  document,
  createCanvas: () => createCanvas(1, 1),
  createImage: () => new Image(),
  createPath: (d) => new Path2D(d),
  loadFonts: async () => {},
};
for (const type of ["svg", "png"]) {
  const result = await exportScene({ type, data, config: { environment } });
  console.log(type, result.outerHTML?.slice(0, 100) ?? result.size);
}
