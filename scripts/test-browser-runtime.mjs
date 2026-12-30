import { chromium } from "playwright-core";
import { resolve, extname } from "node:path";
import { readFileSync, globSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  defaultPreset,
  presentationDefaults,
  presets,
  fonts,
} from "../src/styles.ts";
const browser = await chromium.launch({ channel: "chrome" });
const results = [];
try {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    window.__rendererWorkers = [];
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      constructor(url, options) {
        super(url, options);
        const record = { url: String(url), messages: 0, errors: 0 };
        window.__rendererWorkers.push(record);
        this.addEventListener("message", () => record.messages++);
        this.addEventListener("error", () => record.errors++);
      }
    };
  });
  await context.route("**/*", (route) => {
    assert.equal(
      route.request().method(),
      "GET",
      "Only static file requests are allowed",
    );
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
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const startup = performance.now();
  await page.goto("https://sketchuml.test/");
  await page
    .waitForSelector(".canvas img", { timeout: 15000 })
    .catch(async (error) => {
      console.error(await page.locator("body").innerText());
      throw error;
    });
  writeFileSync(
    ".cache/browser-startup.json",
    JSON.stringify({ firstPreviewMs: performance.now() - startup }),
  );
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
  const extra = await page.evaluate(
    async ({ presets, fonts, presentationDefaults }) => {
      const { render } = await import("/renderer/index.js");
      const source =
        "@startuml\nactor Użytkownik\nUżytkownik -> System: Zażółć gęślą jaźń\n@enduml";
      const timings = [];
      for (const preset of presets)
        for (const fontFamily of Object.values(fonts)) {
          const input = {
            source,
            style: { ...preset.style, ...presentationDefaults, fontFamily },
            scale: 3,
            transparent: true,
          };
          const result = await render(input);
          if (
            !result.svg.includes("Zażółć gęślą jaźń") ||
            (await result.export("png")).size < 100
          )
            throw Error("Preset/font export failed");
          timings.push({
            preset: preset.id,
            fontFamily,
            ms: result.ms,
            reused: result.reused,
          });
        }
      try {
        await render({
          source: "@startuml\nA -> B\nbad syntax\n@enduml",
          style: presets[0].style,
          scale: 1,
          transparent: false,
        });
        throw Error("Invalid source accepted");
      } catch (error) {
        if (!error.line) throw error;
      }
      return timings;
    },
    { presets, fonts, presentationDefaults },
  );
  writeFileSync(".cache/browser-presets.json", JSON.stringify(extra, null, 2));
  await page.evaluate(() => {
    const editor = window.monaco.editor.getEditors()[0];
    editor.setValue("@startuml\nA -> B: Older preview\n@enduml");
    editor.setValue("@startuml\nA -> B: Newest preview\n@enduml");
  });
  await page.waitForFunction(async () => {
    const image = document.querySelector(".canvas img");
    if (!image) return false;
    return (await (await fetch(image.src)).text()).includes("Newest preview");
  });
  for (const format of ["png", "svg", "excalidraw"]) {
    await page.locator('summary[aria-label="Export"]').click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page
        .getByRole("button", {
          name: `Download ${format.toUpperCase()}`,
          exact: true,
        })
        .click(),
    ]);
    assert.equal(download.suggestedFilename(), `diagram.${format}`);
    const file = resolve(".cache", `browser-export.${format}`);
    await download.saveAs(file);
    const data = readFileSync(file);
    assert.ok(data.length > 100, `Empty ${format} export`);
    if (format === "png") {
      assert.equal(data.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    } else if (format === "svg") {
      assert.match(data.toString(), /Newest preview/);
      assert.match(data.toString(), /data:font\/woff2;base64,/);
    } else {
      const scene = JSON.parse(data.toString());
      assert.equal(scene.type, "excalidraw");
      assert.equal(scene.version, 2);
      assert.ok(
        scene.elements.some((element) => element.text === "Newest preview"),
      );
    }
  }
  const workers = await page.evaluate(() => window.__rendererWorkers);
  assert.ok(
    workers.some(
      (worker) =>
        /subset-worker/.test(worker.url) &&
        worker.messages > 0 &&
        worker.errors === 0,
    ),
    "Font subsetting must complete in a separate worker",
  );
  assert.deepEqual(
    errors,
    [],
    "Browser rendering must not fall back after errors",
  );
} finally {
  await browser.close();
}
writeFileSync(".cache/browser-runtime.json", JSON.stringify(results, null, 2));
console.log(
  `Browser runtime: ${results.length} diagrams, font workers and PNG/SVG/Excalidraw downloads passed using static files only`,
);
