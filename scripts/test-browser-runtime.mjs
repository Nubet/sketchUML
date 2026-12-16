import { chromium } from "playwright-core";
import { resolve, extname } from "node:path";
import { readFileSync, globSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { defaultPreset, presentationDefaults } from "../src/styles.ts";
const browser = await chromium.launch({ channel: "chrome" });
const results = [];
try {
  const context = await browser.newContext();
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "https://sketchuml.test")
      throw Error("External request: " + url);
    const file = resolve(
      "web/out",
      "." + (url.pathname === "/" ? "/index.html" : url.pathname),
    );
    const mime = {
      ".js": "text/javascript",
      ".css": "text/css",
      ".html": "text/html",
      ".woff2": "font/woff2",
      ".wasm": "application/wasm",
    }[extname(file)];
    return route.fulfill({ path: file, contentType: mime });
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error("PAGE", error.message));
  page.on("console", (message) => {
    if (message.type() === "error") console.error("CONSOLE", message.text());
  });
  await page.goto("https://sketchuml.test/");
  await page
    .waitForSelector(".canvas img", { timeout: 15000 })
    .catch(async (error) => {
      console.error(await page.locator("body").innerText());
      throw error;
    });
  for (const file of globSync("tests/corpus/*/*.puml").sort()) {
    const input = {
      source: readFileSync(file, "utf8"),
      style: { ...defaultPreset.style, ...presentationDefaults },
      scale: 2,
      transparent: false,
    };
    const result = await page.evaluate(async (input) => {
      const { render } = await import("/renderer/index.js");
      const result = await render(input);
      const start = performance.now();
      const png = await result.export("png");
      return {
        ms: result.ms,
        svg: result.svg.length,
        png: png.size,
        exportMs: performance.now() - start,
      };
    }, input);
    assert.ok(result.svg > 100 && result.png > 100, file);
    results.push({ file, ...result });
  }
} finally {
  await browser.close();
}
writeFileSync(".cache/browser-runtime.json", JSON.stringify(results, null, 2));
console.log(`Browser runtime: ${results.length} diagrams, SVG and PNG passed`);
