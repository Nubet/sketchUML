import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { openRenderer } from "../src/excalidraw/browser.mjs";
import { excalidrawPreset, seedSequence } from "../src/config.ts";
import { comparePixels } from "../tests/visual/pixels.mjs";

const baseline = "tests/visual/baseline";
const manifest = JSON.parse(readFileSync(baseline + "/manifest.json", "utf8"));
const reviewed = JSON.parse(readFileSync("tests/visual/reviewed.json", "utf8"));
const output = "tests/visual/results";
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
function verified(path, expected) {
  const bytes = readFileSync(path);
  assert.equal(hash(bytes), expected, "Baseline or input drift: " + path);
  return bytes;
}
verified("package-lock.json", manifest.lock);
assert.deepEqual(excalidrawPreset, manifest.preset);
assert.deepEqual(seedSequence, manifest.seed);
assert.equal(process.platform, manifest.platform);
assert.equal(process.version, manifest.node);
const browser = await chromium.launch({ channel: "chrome" });
const report = {};
let renderer;
try {
  assert.equal(browser.version(), manifest.chrome, "Chrome version drift");
  renderer = await openRenderer();
  const page = await browser.newPage({ offline: true });
  for (const [name, expected] of Object.entries(manifest.cases)) {
    const base = "examples/" + name + "/";
    verified(base + "source.puml", expected.source);
    const svg = verified(base + "original.svg", expected.svg).toString("utf8");
    const before = verified(baseline + "/" + name + ".png", expected.png);
    const { png } = await renderer.render({ svg });
    const { comparison, diff, ...stats } = await page.evaluate(comparePixels, [
      before.toString("base64"),
      png,
    ]);
    const dir = output + "/" + name;
    mkdirSync(dir, { recursive: true });
    for (const [file, data] of Object.entries({ comparison, diff, after: png }))
      writeFileSync(dir + "/" + file + ".png", Buffer.from(data, "base64"));
    report[name] = { ...stats, sha256: hash(Buffer.from(png, "base64")) };
    console.log(
      name,
      stats.changed,
      "changed pixels",
      stats.resized ? "resized" : "",
    );
  }
  writeFileSync(
    output + "/report.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  if (process.argv.includes("--strict")) {
    for (const name of Object.keys(reviewed)) assert.ok(report[name], name);
    for (const [name, result] of Object.entries(report)) {
      if (reviewed[name]) {
        assert.ok(reviewed[name].reason.trim(), name + " requires a reason");
        assert.deepEqual(result, reviewed[name].result, name + " review drift");
      } else {
        assert.equal(result.changed, 0, name + " requires visual review");
        assert.equal(result.resized, false, name + " dimensions changed");
      }
    }
  }
} finally {
  await renderer?.close();
  await browser.close();
}
