import { execFileSync } from "node:child_process";
import {
  globSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  copyFileSync,
} from "node:fs";
import { basename, dirname } from "node:path";
import { preparePlantUml } from "../src/plantuml/render.mjs";
import { openRenderer } from "../src/excalidraw/browser.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chromium } from "playwright-core";
import { comparePixels } from "../tests/visual/pixels.mjs";
import { excalidrawPreset, seedSequence } from "../src/config.ts";
import { checkGeometry } from "../tests/check-geometry.mjs";

const hash = (data) => createHash("sha256").update(data).digest("hex");
const control = "tests/visual/control/";
const manifest = JSON.parse(readFileSync(control + "manifest.json", "utf8"));
const accepted = JSON.parse(
  readFileSync("tests/visual/baseline/manifest.json", "utf8"),
);
assert.deepEqual(excalidrawPreset, accepted.preset);
assert.deepEqual(seedSequence, accepted.seed);
assert.equal(hash(readFileSync("package-lock.json")), accepted.lock);
const expected = JSON.parse(readFileSync(control + "expected.json", "utf8"));

await preparePlantUml();
const dir = mkdtempSync(".cache/run-");
const cases = globSync("tests/corpus/*/*.puml")
  .sort()
  .map((path) => {
    const family = basename(dirname(path));
    const id = family + "-" + basename(path, ".puml");
    assert.equal(hash(readFileSync(path)), manifest[id].source, id);
    copyFileSync(path, dir + "/" + id + ".puml");
    return { id, family, path };
  });
assert.equal(cases.length, 80);
execFileSync(
  "java",
  [
    "-Xmx384m",
    "-Djava.awt.headless=true",
    "-jar",
    ".cache/plantuml.jar",
    "-charset",
    "UTF-8",
    "-nometadata",
    "-tsvg",
    dir,
  ],
  {
    timeout: 60000,
    env: { ...process.env, PLANTUML_SECURITY_PROFILE: "SANDBOX" },
  },
);
const renderer = await openRenderer();
const browser = await chromium.launch({ channel: "chrome" });
const changes = {};
const out = ".cache/rendered";
mkdirSync(out, { recursive: true });
try {
  assert.equal(browser.version(), accepted.chrome);
  const page = await browser.newPage({ offline: true });
  for (const { id, family, path } of cases) {
    try {
      const svg = readFileSync(dir + "/" + id + ".svg", "utf8");
      const scene = await renderer.prepareScene({ svg });
      const result = await renderer.render({ svg });
      writeFileSync(out + "/" + id + ".png", Buffer.from(result.png, "base64"));
      writeFileSync(out + "/" + id + ".svg", result.svg);
      const before = readFileSync(control + id + ".png");
      assert.equal(hash(before), manifest[id].png);
      const sha = hash(Buffer.from(result.png, "base64"));
      if (sha !== manifest[id].png) {
        const { comparison, diff, changed, resized } = await page.evaluate(
          comparePixels,
          [before.toString("base64"), result.png],
        );
        for (const [suffix, bytes] of Object.entries({ comparison, diff }))
          writeFileSync(
            out + "/" + id + "-" + suffix + ".png",
            Buffer.from(bytes, "base64"),
          );
        changes[id] = { sha, changed, resized };
      }
      await checkGeometry(page, svg, scene, result.svg, family);
    } catch (e) {
      console.error(id, e.message);
      process.exitCode = 1;
    }
  }
  writeFileSync(out + "/changes.json", JSON.stringify(changes, null, 2) + "\n");
  console.log(
    cases.length,
    "cases,",
    Object.keys(changes).length,
    "changed against control",
  );
  assert.deepEqual(changes, expected, "Review differences in " + out);
} finally {
  await renderer.close();
  await browser.close();
}
