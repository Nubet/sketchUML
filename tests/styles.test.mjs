import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { openRenderer } from "../tests/helpers/browser.mjs";
import {
  defaultPreset,
  presets,
  renderConfig,
  fonts,
  fills,
  isStyle,
} from "../src/styles.ts";
let renderer;
before(async () => {
  renderer = await openRenderer();
});
after(() => renderer.close());
test("Artist Light renders six diagrams deterministically and preserves platform-matched PNGs", async (t) => {
  const baseline = JSON.parse(
    readFileSync("tests/visual/baseline/manifest.json"),
  );
  const reviewed = JSON.parse(readFileSync("tests/visual/reviewed.json"));
  const matchesPlatform = baseline.platform === process.platform;
  if (!matchesPlatform)
    t.diagnostic(
      `PNG baseline is ${baseline.platform}; checking repeatability on ${process.platform} instead of cross-platform raster hashes.`,
    );
  for (const name of [
    "class",
    "fulfillment",
    "use-case",
    "portal",
    "sequence",
    "checkout",
  ]) {
    const svg = readFileSync("examples/" + name + "/original.svg", "utf8");
    const result = await renderer.render({
      svg,
      preset: renderConfig(defaultPreset.style, 2, false),
    });
    assert.equal(
      createHash("sha256")
        .update(Buffer.from(result.png, "base64"))
        .digest("hex"),
      matchesPlatform
        ? (reviewed[name]?.result.sha256 ?? baseline.cases[name].png)
        : createHash("sha256")
            .update(
              Buffer.from(
                (
                  await renderer.render({
                    svg,
                    preset: renderConfig(defaultPreset.style, 2, false),
                  })
                ).png,
                "base64",
              ),
            )
            .digest("hex"),
      name,
    );
  }
});
test("style overrides leave message and relation geometry, dash and marker fills intact", async () => {
  for (const name of ["fulfillment", "sequence", "use-case"]) {
    const svg = readFileSync("examples/" + name + "/original.svg", "utf8");
    const scene = (style) =>
      renderer.prepareScene({ svg, preset: renderConfig(style, 2, false) });
    const original = await scene(defaultPreset.style);
    const styled = await scene({
      ...defaultPreset.style,
      strokeStyle: "dotted",
      backgroundColor: "#ffc9c9",
      edges: "round",
      fillStyle: "zigzag",
    });
    const lines = (elements) => elements.filter((e) => e.type === "line");
    assert.deepEqual(lines(styled), lines(original));
    assert.ok(
      styled.some(
        (e) =>
          e.strokeStyle === "dotted" &&
          e.fillStyle === "zigzag" &&
          e.backgroundColor === "#ffc9c9",
      ),
      name,
    );
  }
});
test("all drawing themes, fill patterns and public embedded families are available", async () => {
  assert.equal(
    new Set(presets.map((p) => p.style.roughness + "/" + p.style.theme)).size,
    6,
  );
  assert.ok(presets.every((p) => isStyle(p.style)));
  assert.equal(isStyle({ ...defaultPreset.style, opacity: 101 }), false);
  const svg = readFileSync("examples/class/original.svg", "utf8");
  for (const [index, [name, fontFamily]] of Object.entries(fonts).entries()) {
    const style = {
      ...defaultPreset.style,
      fontFamily,
      fillStyle: fills[index],
      backgroundColor: "#ffc9c9",
      opacity: 70,
    };
    const result = await renderer.render({
      svg,
      preset: renderConfig(style, 1, false),
    });
    assert.ok(
      result.svg.includes('font-family="' + name) &&
        result.svg.includes("base64,"),
      name,
    );
    assert.match(result.svg, /opacity="0.7"/);
  }
});
