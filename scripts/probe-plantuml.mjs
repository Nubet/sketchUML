import { chromium } from "playwright-core";
import { readFileSync, writeFileSync, globSync, mkdirSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { openRenderer } from "../src/excalidraw/browser.mjs";
import { checkGeometry } from "../tests/check-geometry.mjs";
import * as viz from "@viz-js/viz";
import * as engine from "@plantuml/mcp-js/engine.js";
globalThis.Viz = viz;

const browser = await chromium.launch({ channel: "chrome" });
const renderer = await openRenderer();
const results = [];
mkdirSync(".cache/migration-js", { recursive: true });
try {
  const page = await browser.newPage();
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "https://probe.local") return route.abort();
    if (url.pathname === "/")
      return route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><body></body>",
      });
    if (!["/plantuml.js", "/viz-global.js"].includes(url.pathname))
      return route.abort();
    return route.fulfill({
      path: resolve("node_modules/@plantuml/core" + url.pathname),
      contentType: "text/javascript",
    });
  });
  await page.goto("https://probe.local/");
  await page.addScriptTag({ url: "/viz-global.js" });
  await page.evaluate(async () => {
    window.engine = await import("/plantuml.js");
  });
  for (const file of globSync("tests/corpus/*/*.puml").sort()) {
    const family = basename(dirname(file));
    const id = family + "-" + basename(file, ".puml");
    const start = performance.now();
    try {
      let svg = await page.evaluate(
        (source) =>
          new Promise((ok, fail) =>
            window.engine.renderToString(source.split(/\r?\n/), ok, fail),
          ),
        readFileSync(file, "utf8"),
      );
      if (process.argv.includes("--headless")) {
        const result = await new Promise((ok) =>
          engine.renderSvg(readFileSync(file, "utf8"), (json) =>
            ok(JSON.parse(json)),
          ),
        );
        if (!result.valid) throw Error(JSON.stringify(result));
        svg = result.svg;
      }
      const type = {
        activity: "ACTIVITY",
        class: "CLASS",
        object: "CLASS",
        sequence: "SEQUENCE",
        state: "STATE",
        component: "DESCRIPTION",
        deployment: "DESCRIPTION",
        "use-case": "DESCRIPTION",
      }[family];
      svg = svg.replace("<svg ", `<svg data-diagram-type="${type}" `);
      const layoutMs = performance.now() - start;
      writeFileSync(`.cache/migration-js/${id}.layout.svg`, svg);
      const scene = await renderer.prepareScene({ svg });
      const result = await renderer.render({ svg });
      await checkGeometry(page, svg, scene, result.svg, family);
      writeFileSync(`.cache/migration-js/${id}.svg`, result.svg);
      writeFileSync(
        `.cache/migration-js/${id}.png`,
        Buffer.from(result.png, "base64"),
      );
      results.push({
        id,
        layoutMs,
        totalMs: performance.now() - start,
        elements: scene.length,
      });
    } catch (error) {
      results.push({ id, error: String(error) });
    }
  }
} finally {
  await renderer.close();
  await browser.close();
}
writeFileSync(
  ".cache/migration-js/report.json",
  JSON.stringify(results, null, 2),
);
console.log(
  JSON.stringify(
    { cases: results.length, failures: results.filter((r) => r.error) },
    null,
    2,
  ),
);
