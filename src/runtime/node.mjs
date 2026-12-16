import { build } from "esbuild";
import { createCanvas, GlobalFonts, Image, Path2D } from "@napi-rs/canvas";
import { DOMParser, parseHTML } from "linkedom";
import { readFileSync, mkdirSync, globSync } from "node:fs";
import { resolve, basename } from "node:path";
import { pathToFileURL } from "node:url";
import * as engine from "@plantuml/mcp-js/engine.js";
import * as viz from "@viz-js/viz";
import { createLayoutEngine } from "../plantuml/layout.mjs";
import { createPipeline } from "../pipeline.mjs";

const root = resolve(import.meta.dirname, "../..");
let initialization;
async function initialize() {
  const { document, Element, HTMLElement } = parseHTML(
    "<!doctype html><html><body></body></html>",
  );
  // The installed Excalidraw barrel also initializes editor polyfills. Keep
  // their compatibility globals confined to this Node runtime adapter.
  globalThis.Element ??= Element;
  globalThis.HTMLElement ??= HTMLElement;
  globalThis.window ??= { devicePixelRatio: 1 };
  const fonts = resolve(
    root,
    "node_modules/@excalidraw/excalidraw/dist/prod/fonts",
  );
  const names = {
    ComicShanns: "Comic Shanns",
    Lilita: "Lilita One",
    Liberation: "Liberation Sans",
  };
  for (const file of globSync(fonts.replaceAll("\\", "/") + "/*/*.woff2")) {
    const family = basename(resolve(file, ".."));
    if (!GlobalFonts.registerFromPath(file, names[family] ?? family)) {
      throw Error("Unable to register font: " + file);
    }
  }
  const directory = resolve(root, ".cache/runtime");
  mkdirSync(directory, { recursive: true });
  const bundle = resolve(directory, "scene.mjs");
  await build({
    stdin: {
      contents:
        'export * from "./src/excalidraw/scene.js"; export {Fonts,setCustomTextMetricsProvider} from "@excalidraw/excalidraw";',
      resolveDir: root,
    },
    bundle: true,
    format: "esm",
    platform: "node",
    outfile: bundle,
    loader: { ".css": "empty" },
    define: {
      "process.env.NODE_ENV": '"production"',
      setTimeout: "runtimeTimeout",
    },
    banner: {
      js: "const runtimeTimeout = (...args) => { const timer = globalThis.setTimeout(...args); timer.unref(); return timer; };",
    },
  });
  const scene = await import(pathToFileURL(bundle).href);
  const measure = createCanvas(1, 1).getContext("2d");
  const textMetrics = {
    getLineWidth(text, font) {
      measure.font = font;
      return measure.measureText(text).width;
    },
  };
  scene.setCustomTextMetricsProvider(textMetrics);
  for (const font of scene.Fonts.registered.values()) {
    for (const face of font.fontFaces) {
      face.fetchFont = async (url) => {
        const path = new URL(url).pathname;
        const relative = path.slice(path.indexOf("/fonts/") + 7);
        const bytes = readFileSync(resolve(fonts, relative));
        return bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength,
        );
      };
      // Node embeds the installed font rather than invoking the browser-only
      // subset worker. This also guarantees offline, standalone SVG exports.
      face.getContent = async () =>
        "data:font/woff2;base64," +
        Buffer.from(await face.fetchFont(face.urls[0])).toString("base64");
    }
  }
  const geometry = {
    parseSvg: (source) =>
      new DOMParser().parseFromString(source, "image/svg+xml"),
    measure,
  };
  const environment = {
    document,
    createCanvas: () => createCanvas(1, 1),
    createImage: () => new Image(),
    createPath: (d) => new Path2D(d),
    textMetrics,
    loadFonts: async () => {},
  };
  let graphviz;
  globalThis.Viz = { instance: () => (graphviz ??= viz.instance()) };
  return { ...scene, geometry, environment };
}
export async function createNodeRenderer() {
  const runtime = await (initialization ??= initialize());
  return createPipeline({
    layout: createLayoutEngine(engine),
    scene: (svg, input) => runtime.createScene(svg, input, runtime.geometry),
    exportScene: (scene, input, format) =>
      runtime.exportDiagramScene(scene, input, format, runtime.environment),
  });
}
