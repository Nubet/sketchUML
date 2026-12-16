import assert from "node:assert/strict";
import { globSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname } from "node:path";
import { chromium } from "playwright-core";
import { createNodeRenderer } from "../src/runtime/node.mjs";
import {
  defaultPreset,
  presets,
  presentationDefaults,
  fonts,
} from "../src/styles.ts";
import { checkGeometry } from "../tests/check-geometry.mjs";
import { createLayoutEngine } from "../src/plantuml/layout.mjs";
import * as engine from "@plantuml/mcp-js/engine.js";
import { semantics } from "../tests/runtime/semantics.mjs";
const baseline = JSON.parse(
  readFileSync("tests/runtime/semantics.json", "utf8"),
);
const start = performance.now();
const renderer = await createNodeRenderer();
const initializationMs = performance.now() - start;
const layout = createLayoutEngine(engine);
const browser = await chromium.launch({ channel: "chrome" });
const results = [];
mkdirSync(".cache/node-runtime", { recursive: true });
const savedFetch = globalThis.fetch;
globalThis.fetch = () => {
  throw Error("Node runtime attempted network access");
};
try {
  const page = await browser.newPage({ offline: true });
  for (const file of globSync("tests/corpus/*/*.puml").sort()) {
    const source = readFileSync(file, "utf8");
    const input = {
      source,
      style: defaultPreset.style,
      scale: 2,
      transparent: false,
    };
    const before = performance.now();
    const { scene } = await renderer.prepare(input);
    const prepareMs = performance.now() - before;
    const exportStart = performance.now();
    const svg = await renderer.export(scene, input, "svg");
    const png = Buffer.from(
      await (await renderer.export(scene, input, "png")).arrayBuffer(),
    );
    const exportMs = performance.now() - exportStart;
    const family = basename(dirname(file));
    const raw = await layout(source, input.style);
    const id = family + "-" + basename(file, ".puml");
    assert.deepEqual(
      semantics(raw),
      baseline[id],
      id + ": JVM semantics changed",
    );
    await checkGeometry(page, raw, scene.data.elements, svg, family);
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.match(svg, /data:font\/woff2;base64,/);
    writeFileSync(`.cache/node-runtime/${id}.svg`, svg);
    writeFileSync(`.cache/node-runtime/${id}.png`, png);
    results.push({
      id,
      prepareMs,
      exportMs,
      elements: scene.data.elements.length,
    });
  }
  for (const preset of presets)
    for (const fontFamily of Object.values(fonts)) {
      const input = {
        source:
          "@startuml\nactor Użytkownik\nUżytkownik -> System: Zażółć gęślą jaźń\n@enduml",
        style: { ...preset.style, ...presentationDefaults, fontFamily },
        scale: 3,
        transparent: true,
      };
      const { scene } = await renderer.prepare(input);
      const svg = await renderer.export(scene, input, "svg");
      assert.match(svg, /Zażółć gęślą jaźń/);
      assert.ok((await renderer.export(scene, input, "png")).size > 100);
    }
} finally {
  globalThis.fetch = savedFetch;
  await browser.close();
}
writeFileSync(
  ".cache/node-runtime/report.json",
  JSON.stringify({ initializationMs, results }, null, 2),
);
console.log(
  `Node runtime: ${results.length} diagrams, geometry, SVG, PNG, presets and offline export passed`,
);
