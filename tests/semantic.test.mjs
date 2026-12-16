import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  classify,
  roleColors,
  darkRoleColors,
  validPalette,
} from "../src/semantic.ts";
import { simplifyRoutes } from "../src/geometry/routing.ts";
import {
  defaultPreset,
  presentationDefaults,
  renderConfig,
  isStyle,
} from "../src/styles.ts";
import { layoutOptions } from "../tests/helpers/jvm.mjs";
import { layoutDiagram } from "../tests/helpers/diagram.mjs";
import { openRenderer } from "../tests/helpers/browser.mjs";

test("UML declarations and diagram context resolve ambiguous labels", () => {
  for (const [type, name, declaration, expected] of [
    ["CLASS", "Catalog", "interface Catalog", "client"],
    ["CLASS", "Catalog", "abstract class Catalog", "external"],
    ["CLASS", "Catalog", "class Catalog", "storage"],
    ["CLASS", "HistoryService", "class HistoryService", "service"],
    ["DESCRIPTION", "Worker", "node Worker", "client"],
    ["DESCRIPTION", "Catalog", "database Catalog", "storage"],
    ["DESCRIPTION", "SQL and S3 adapters", "", "service"],
    ["STATE", "Awaiting confirmation", "", "external"],
    ["STATE", "Processing", "", "service"],
    ["STATE", "Completed", "", "storage"],
    ["STATE", "RequestRejected", "", "error"],
  ])
    assert.equal(classify(type, name, declaration), expected, name);
});
test("custom colors are bounded and do not invalidate geometry", () => {
  assert.ok(validPalette({ client: ["#abc123", "#001122"] }));
  for (const value of [
    { client: ["red", "blue"] },
    { client: [] },
    { unknown: roleColors.client },
    null,
    [],
  ])
    assert.equal(validPalette(value), false);
  assert.equal(isStyle({ ...defaultPreset.style, padding: -1 }), false);
  assert.deepEqual(
    layoutOptions({ ...presentationDefaults, semantic: false }),
    layoutOptions(presentationDefaults),
  );
  assert.notDeepEqual(
    layoutOptions({ ...presentationDefaults, spacing: "wide" }),
    layoutOptions(presentationDefaults),
  );
});
test("routing keeps terminal tangents and avoids labels", () => {
  const points = [
    [0, 0],
    [10, 0],
    [50, 4],
    [90, 0],
    [100, 0],
  ].map(([x, y]) => ({ x, y }));
  const stroke = { node: { matches: () => true, closest: () => null }, points };
  simplifyRoutes(
    [stroke],
    [],
    [{ left: 40, right: 60, top: -1, bottom: 1 }],
    2,
  );
  assert.equal(stroke.points, points);
  simplifyRoutes([stroke], [], [], 2);
  assert.deepEqual(stroke.points, [points[0], points[1], points[3], points[4]]);
});
test("HashTune renders role fills, weak boundaries and four text sizes", async (t) => {
  const renderer = await openRenderer();
  t.after(() => renderer.close());
  const style = {
    ...defaultPreset.style,
    ...presentationDefaults,
    rolePalette: { client: ["#ddffee", "#123456"] },
  };
  async function scene(name) {
    const source = readFileSync("tests/hashtune/" + name + ".puml", "utf8");
    const svg = await layoutDiagram(source, layoutOptions(style));
    return renderer.prepareScene({
      svg,
      preset: {
        ...renderConfig(style, 2, false),
        sourceLines: source.split(/\r?\n/),
      },
    });
  }
  const components = await scene("components");
  for (const color of ["#ddffee", "#e5dbff", "#d3f9d8", "#fff3bf"])
    assert.ok(
      components.some((e) => e.backgroundColor === color),
      color,
    );
  assert.ok(
    components.some((e) => e.backgroundColor === "#f1f3f5" && e.opacity < 100),
  );
  const sizes = new Set(
    [...components, ...(await scene("entities"))].map((e) => e.fontSize),
  );
  for (const size of [25, 20, 18, 17]) assert.ok(sizes.has(size), String(size));
  const states = await scene("job-states");
  assert.ok(states.some((e) => e.backgroundColor === "#ffe3e3"));
  assert.ok(
    states.some((e) => e.type === "line" && e.strokeColor === "#c92a2a"),
  );
});

test("dark role overrides are isolated and exported exactly once", async (t) => {
  const renderer = await openRenderer();
  t.after(() => renderer.close());
  const style = {
    ...defaultPreset.style,
    ...presentationDefaults,
    theme: "dark",
    rolePalette: { client: ["#abcdef", "#123456"] },
    darkRolePalette: { client: ["#102030", "#90a0b0"] },
  };
  assert.ok(isStyle(style));
  assert.equal(
    isStyle({
      ...style,
      darkRolePalette: { client: ["not-a-color", "#123456"] },
    }),
    false,
  );
  const source = readFileSync("tests/hashtune/components.puml", "utf8");
  const svg = await layoutDiagram(source, layoutOptions(style));
  const input = (theme) => ({
    svg,
    preset: {
      ...renderConfig({ ...style, theme }, 1, false),
      sourceLines: source.split(/\r?\n/),
    },
  });
  const dark = await renderer.render(input("dark"));
  for (const color of [
    "#121212",
    "#d3d3d3",
    ...style.darkRolePalette.client,
    ...darkRoleColors.service,
    ...darkRoleColors.storage,
    ...darkRoleColors.external,
    ...darkRoleColors.boundary,
  ])
    assert.ok(dark.svg.includes(color), color);
  assert.ok(!dark.svg.includes("#abcdef"));
  const light = await renderer.prepareScene(input("light"));
  assert.ok(light.some((e) => e.backgroundColor === "#abcdef"));
  assert.equal(renderConfig(style, 1, true).export.background, false);
  const paper = await renderer.prepareScene({
    svg,
    preset: {
      ...renderConfig({ ...style, paperInk: true }, 1, true),
      sourceLines: source.split(/\r?\n/),
    },
  });
  assert.ok(paper.some((e) => e.backgroundColor === darkRoleColors.service[0]));
  assert.ok(
    paper.some((e) => e.text === "REST + JWT" && e.strokeColor === "#1e1e1e"),
  );
  assert.ok(
    paper.some((e) => e.text === "Audio engine" && e.strokeColor === "#d3d3d3"),
  );
});
