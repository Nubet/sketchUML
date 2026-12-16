import { test } from "node:test";
import assert from "node:assert/strict";
import { applyDarkModeFilter } from "@excalidraw/common";
import { presets, isStyle } from "../src/styles.ts";
import { palettes, paletteFor } from "../src/palettes.ts";
function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((pair) => parseInt(pair, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
test("palettes preserve presets and contrast on both node and canvas", () => {
  for (const { style } of presets) {
    assert.equal(paletteFor(style)?.name, "Classic");
    for (const { name, colors } of palettes) {
      const selected = { ...style, ...colors };
      assert.ok(isStyle(selected));
      assert.equal(paletteFor(selected)?.name, name);
      const [ink, ...backgrounds] = [
        selected.strokeColor,
        selected.backgroundColor,
        selected.canvasColor,
      ].map((c) =>
        luminance(style.theme === "dark" ? applyDarkModeFilter(c) : c),
      );
      for (const bg of backgrounds) {
        const ratio = (Math.max(ink, bg) + 0.05) / (Math.min(ink, bg) + 0.05);
        assert.ok(ratio >= 4.5, name + " " + style.theme + " " + ratio);
      }
    }
  }
});

import {
  looks,
  visualStyle,
  schemeColors,
  schemes,
  texture,
  pigment,
} from "../src/visual.ts";
import { classify, roles } from "../src/semantic.ts";
test("visual styles preserve drawing choices and resolve individual role overrides", () => {
  for (const { style } of presets) {
    for (const name of Object.keys(looks)) {
      const next = { ...style, ...visualStyle(name), semantic: true };
      assert.ok(isStyle(next));
      assert.equal(next.roughness, style.roughness);
      assert.equal(next.fontFamily, style.fontFamily);
    }
    for (const scheme of schemes) {
      const pairs = schemeColors(scheme, style.theme);
      for (const role of roles) {
        const [fill, stroke] = pairs[role];
        const bg = luminance(
          pigment(
            { ...style, semantic: true, visual: "bold" },
            fill,
            stroke,
            role,
          ),
        );
        const ink = luminance(style.theme === "dark" ? "#e9ecef" : "#1e1e1e");
        assert.ok(
          (Math.max(ink, bg) + 0.05) / (Math.min(ink, bg) + 0.05) >= 4.5,
          scheme + " " + role + " " + style.theme,
        );
      }
    }
  }
  const mixed = {
    ...presets[0].style,
    ...visualStyle("mixed"),
    roleFills: { external: "solid" },
  };
  assert.equal(texture(mixed, "storage").fillStyle, "hachure");
  assert.equal(texture(mixed, "external").fillStyle, "solid");
  assert.equal(classify("DESCRIPTION", "PostgreSQL"), "storage");
  assert.equal(isStyle({ ...mixed, roleEdges: { service: "invalid" } }), false);
});
