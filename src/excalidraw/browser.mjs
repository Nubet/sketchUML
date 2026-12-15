import { build } from "esbuild";
import { chromium } from "playwright-core";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");

export async function openRenderer() {
  const bundle = await build({
    entryPoints: [resolve(import.meta.dirname, "export.js")],
    bundle: true,
    write: false,
    format: "iife",
    globalName: "renderer",
    define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".css": "empty" },
    logLevel: "silent",
  });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    await page.route("**/*", (route) => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin !== "https://render.local") return route.abort();
      if (pathname === "/")
        return route.fulfill({
          contentType: "text/html",
          body: '<!doctype html><meta charset="utf-8"><body></body>',
        });
      if (/^\/fonts\/[\w-]+\/[\w.-]+\.woff2$/.test(pathname))
        return route.fulfill({
          path: resolve(
            root,
            "node_modules/@excalidraw/excalidraw/dist/prod" + pathname,
          ),
        });
      return route.abort();
    });
    await page.goto("https://render.local/");
    await page.evaluate(() => (window.EXCALIDRAW_ASSET_PATH = "/"));
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    return {
      prepareScene: (input) =>
        page.evaluate((input) => window.renderer.prepareScene(input), input),
      render: (input) =>
        page.evaluate((input) => window.renderer.render(input), input),
      close: () => browser.close(),
    };
  } catch (error) {
    await browser.close();
    throw error;
  }
}
