import assert from "node:assert/strict";
import { globSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
const results = [];
try {
  const page = await browser.newPage({ offline: true });
  for (const file of globSync(".cache/node-runtime/*.svg").sort()) {
    const svg = readFileSync(file, "utf8");
    const png = readFileSync(file.replace(/\.svg$/, ".png")).toString("base64");
    const result = await page.evaluate(
      async ({ svg, png }) => {
        const raster = new Image(),
          vector = new Image();
        raster.src = "data:image/png;base64," + png;
        vector.src = URL.createObjectURL(
          new Blob([svg], { type: "image/svg+xml" }),
        );
        await Promise.all([raster.decode(), vector.decode()]);
        const canvas = document.createElement("canvas");
        canvas.width = raster.width;
        canvas.height = raster.height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const pixels = (image) => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        };
        const a = pixels(raster),
          b = pixels(vector);
        let error = 0;
        for (let i = 0; i < a.length; i++) error += Math.abs(a[i] - b[i]);
        URL.revokeObjectURL(vector.src);
        return {
          meanChannelError: error / a.length,
          width: raster.width,
          height: raster.height,
        };
      },
      { svg, png },
    );
    assert.ok(
      result.meanChannelError < 12,
      file + ": SVG/raster visual mismatch",
    );
    results.push({ file, ...result });
  }
  assert.equal(results.length, 80, "Run npm run test:corpus first");
} finally {
  await browser.close();
}
writeFileSync(
  ".cache/node-runtime/visual.json",
  JSON.stringify(results, null, 2),
);
console.log(`Visual exports: ${results.length} SVG/PNG pairs passed`);
