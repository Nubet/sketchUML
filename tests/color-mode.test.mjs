import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createNodeRenderer } from "../src/runtime/node.mjs";
import {
  defaultPreset,
  presentationDefaults,
  roleColoring,
} from "../src/styles.ts";
import { schemeColors } from "../src/visual.ts";
import { palettes } from "../src/palettes.ts";
test("role palettes repaint every family after uniform colors without rerunning layout", async () => {
  const renderer = await createNodeRenderer();
  for (const file of [
    "class/checkout",
    "sequence/payment",
    "activity/orders",
    "state/order",
    "component/layers",
    "deployment/cluster",
    "object/user",
    "use-case/library",
  ]) {
    const source = readFileSync("tests/corpus/" + file + ".puml", "utf8");
    let style = { ...defaultPreset.style, ...presentationDefaults };
    await renderer.prepare({ source, style });
    style = { ...roleColoring(style, false), ...palettes[1].colors };
    await renderer.prepare({ source, style });
    style = roleColoring(style, true);
    assert.equal(style.strokeColor, defaultPreset.style.strokeColor);
    const colors = [];
    for (const scheme of ["ocean", "forest", "pastel"]) {
      style = { ...style, rolePalette: schemeColors(scheme, "light") };
      const result = await renderer.prepare({ source, style });
      assert.ok(result.reused, file);
      colors.push(
        JSON.stringify(
          result.scene.data.elements.map(({ backgroundColor, strokeColor }) => [
            backgroundColor,
            strokeColor,
          ]),
        ),
      );
    }
    assert.equal(new Set(colors).size, 3, file);
  }
});
