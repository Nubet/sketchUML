import assert from "node:assert/strict";
import test from "node:test";
import {
  SketchUMLError,
  parseRoleEntries,
  resolveStyle,
} from "../src/options.ts";

test("resolveStyle applies precedence and validates options without filesystem IO", () => {
  const result = resolveStyle({
    config: {
      preset: "artist-dark",
      style: { visual: "hatch", fontSize: 16 },
      scale: 3,
      transparent: true,
    },
    visual: "mixed",
    scheme: "ocean",
    palette: { client: ["#dbeafe", "#1d4ed8"] },
    roleFills: { storage: "zigzag" },
    roleEdges: { service: "sharp" },
    drawing: "Architect",
    spacing: "wide",
    padding: 24,
  });

  assert.equal(result.preset.id, "artist-dark");
  assert.equal(result.scale, 3);
  assert.equal(result.transparent, true);
  assert.equal(result.style.roughness, 0);
  assert.equal(result.style.visual, "mixed");
  assert.equal(result.style.spacing, "wide");
  assert.equal(result.style.padding, 24);
  assert.equal(result.style.fontSize, 16);
  assert.deepEqual(result.style.roleFills, { storage: "zigzag" });
  assert.deepEqual(result.style.roleEdges, { service: "sharp" });
  assert.deepEqual(result.style.darkRolePalette?.client, [
    "#dbeafe",
    "#1d4ed8",
  ]);
  const disabled = resolveStyle({
    config: {
      preset: "artist-dark",
      transparent: true,
      style: { paperInk: true },
    },
    paperInk: false,
    transparent: false,
  });
  assert.equal(disabled.style.paperInk, false);
});

test("resolveStyle throws SketchUMLError with INVALID_ARGUMENTS for invalid input", () => {
  for (const input of [
    { preset: "missing" },
    { config: { unknown: true } },
    { config: { style: { unknown: true } } },
    { visual: "missing" },
    { scheme: "ocean", semantic: false },
    { palette: { client: ["red", "#000000"] } },
    { scale: 4 },
    { scale: null },
    { transparent: null },
    { config: null },
    { roleFills: null },
    { roleEdges: 123 },
    { paperInk: true, transparent: false },
    { padding: 200 },
  ]) {
    assert.throws(
      () => resolveStyle(input),
      (error) =>
        error instanceof SketchUMLError && error.code === "INVALID_ARGUMENTS",
    );
  }
  const preserved = resolveStyle({
    config: { style: { semantic: undefined, hierarchy: undefined } },
  });
  assert.equal(preserved.style.semantic, true);
  assert.equal(preserved.style.hierarchy, true);
});

test("parseRoleEntries parses valid entries and rejects malformed input", () => {
  assert.deepEqual(
    parseRoleEntries(["storage=hachure", "client=zigzag"], "role-fill"),
    { storage: "hachure", client: "zigzag" },
  );
  for (const entry of ["missing", "unknown=hachure", "storage=", "storage=a=b"])
    assert.throws(
      () => parseRoleEntries([entry], "role-fill"),
      (error) =>
        error instanceof SketchUMLError && error.code === "INVALID_ARGUMENTS",
    );
});
