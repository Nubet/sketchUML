import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { openRenderer } from "../src/excalidraw/browser.mjs";
import { presets, renderConfig, defaultPreset } from "../src/styles.ts";
import { preparePlantUml, plantUml } from "../src/plantuml/render.mjs";

await preparePlantUml();
const dir = ".cache/presets";
mkdirSync(dir, { recursive: true });
mkdirSync("web/public/presets", { recursive: true });
const demo = plantUml(
  "@startuml\nleft to right direction\nclass API\nclass DB\nhide empty members\nhide circle\nAPI --> DB\n@enduml",
  "svg",
).toString();
const renderer = await openRenderer();
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ offline: true });
const rows = [];
let body = "";
try {
  for (const { id, style } of presets) {
    const result = await renderer.render({
      svg: demo,
      preset: renderConfig(style, 2, false),
    });
    writeFileSync(
      "web/public/presets/" + id + ".png",
      Buffer.from(result.png, "base64"),
    );
  }
  for (const name of ["class", "use-case", "sequence"]) {
    const svg = readFileSync("examples/" + name + "/original.svg", "utf8");
    body += "<h2>" + name + "</h2><section>";
    for (const p of presets) {
      const result = await renderer.render({
        svg,
        preset: renderConfig(p.style, 2, false),
      });
      const base = name + "-" + p.id;
      const png = Buffer.from(result.png, "base64");
      if (p === defaultPreset)
        assert.ok(
          png.equals(
            readFileSync("tests/visual/results/" + name + "/after.png"),
          ),
          name,
        );
      writeFileSync(dir + "/" + base + ".png", png);
      writeFileSync(dir + "/" + base + ".svg", result.svg);
      const metrics = await page.evaluate(async ({ svg, png }) => {
        const raster = new Image(),
          vector = new Image();
        raster.src = "data:image/png;base64," + png;
        vector.src = URL.createObjectURL(
          new Blob([svg], { type: "image/svg+xml" }),
        );
        await Promise.all([raster.decode(), vector.decode()]);
        const canvas = document.createElement("canvas");
        const w = (canvas.width = raster.width),
          h = (canvas.height = raster.height);
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const pixels = (img) => {
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          return ctx.getImageData(0, 0, w, h).data;
        };
        const a = pixels(raster),
          b = pixels(vector);
        let error = 0;
        for (let i = 0; i < a.length; i++) error += Math.abs(a[i] - b[i]);
        return {
          w,
          h,
          svgWidth: vector.width,
          svgHeight: vector.height,
          corner: [a[0], b[0]],
          meanError: error / a.length,
        };
      }, result);
      rows.push({ base, ...metrics });
      body +=
        "<figure><figcaption>" +
        p.name +
        ' · <a href="' +
        base +
        '.svg">SVG</a> · <a href="' +
        base +
        '.png">PNG</a></figcaption><img src="' +
        base +
        '.svg" alt="' +
        base +
        '"></figure>';
    }
    body += "</section>";
  }
  writeFileSync(
    dir + "/index.html",
    `<!doctype html><meta charset="utf-8"><title>SketchUML presets</title><style>body{font:14px system-ui;margin:24px;color:#242837;background:#f1f3f6}section{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}figure{margin:0}img{width:100%;display:block}figcaption{padding:10px 0}a{color:#5943bc}h2{text-transform:capitalize}button{padding:6px 12px}@media(max-width:700px){section{grid-template-columns:1fr}}</style><h1>SketchUML</h1><button onclick="for(const img of document.images)img.src=img.src.replace(/\\.(png|svg)$/,'.'+this.value);this.textContent='Show '+(this.value=this.value==='png'?'svg':'png').toUpperCase()" value="png">Show PNG</button>` +
      body,
  );
  writeFileSync(dir + "/metrics.json", JSON.stringify(rows, null, 2));
  console.table(
    rows.map(({ base, corner, meanError }) => ({
      base,
      corner: corner.join("/"),
      meanError: meanError.toFixed(2),
    })),
  );
  for (const row of rows) {
    assert.ok(
      Math.abs(row.w - 2 * row.svgWidth) <= 2 &&
        Math.abs(row.h - 2 * row.svgHeight) <= 2,
      row.base,
    );
    assert.ok(
      row.meanError < 10 && Math.abs(row.corner[0] - row.corner[1]) < 3,
      row.base,
    );
  }
} finally {
  await renderer.close();
  await browser.close();
}
