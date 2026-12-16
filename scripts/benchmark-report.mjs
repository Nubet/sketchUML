import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  globSync,
  statSync,
} from "node:fs";
import { gzipSync } from "node:zlib";
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const average = (rows, key) =>
  Math.round(rows.reduce((total, row) => total + row[key], 0) / rows.length);
const node = read(".cache/node-runtime/report.json");
const browser = read(".cache/browser-runtime.json");
const presets = read(".cache/browser-presets.json");
const assets = globSync("web/out/renderer/**/*").filter((file) =>
  statSync(file).isFile(),
);
const report = {
  platform: process.platform,
  nodeVersion: process.version,
  plantuml: "1.2026.10",
  excalidraw: "0.18.0-0d9da45",
  cases: 80,
  types: [
    "activity",
    "class",
    "component",
    "deployment",
    "object",
    "sequence",
    "state",
    "use-case",
  ],
  node: {
    initializationMs: Math.round(node.initializationMs),
    firstPrepareMs: Math.round(node.results[0].prepareMs),
    meanPrepareMs: average(node.results, "prepareMs"),
    meanExportSvgAndPngMs: average(node.results, "exportMs"),
  },
  browser: {
    ...read(".cache/browser-startup.json"),
    meanRenderSvgMs: average(browser, "ms"),
    meanExportPngMs: average(browser, "exportMs"),
    meanPresetFontChangeMs: average(presets, "ms"),
  },
  assets: assets.map((file) => ({
    file: file.replaceAll("\\", "/"),
    bytes: statSync(file).size,
    gzipBytes: gzipSync(readFileSync(file)).length,
  })),
  webBytes: globSync("web/out/**/*")
    .filter((file) => statSync(file).isFile())
    .reduce((total, file) => total + statSync(file).size, 0),
  limitations: [
    "Historical pixel baseline requires Chrome 158; tests ran on Chrome 159 without replacing snapshots.",
    "Native Canvas font metrics and JS Graphviz produce natural layout and raster differences.",
    "Node SVG embeds complete local font faces; browser exports subset fonts on the main thread if worker bundling is unavailable.",
  ],
};
mkdirSync("tests/runtime", { recursive: true });
writeFileSync(
  "tests/runtime/report.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    {
      node: report.node,
      browser: report.browser,
      rendererBytes: report.assets.reduce((n, r) => n + r.bytes, 0),
      rendererGzipBytes: report.assets.reduce((n, r) => n + r.gzipBytes, 0),
    },
    null,
    2,
  ),
);
