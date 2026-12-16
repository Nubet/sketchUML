import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveOptions, choices } from "../scripts/diagram-options.mjs";

test("CLI exposes every advanced style field and validates role overrides", () => {
  const { style } = resolveOptions({
    drawing: "Architect",
    theme: "dark",
    font: "Nunito",
    "font-size": String(choices["font-size"][0]),
    fill: "hachure",
    "stroke-width": "2",
    "stroke-style": "dashed",
    edges: "round",
    opacity: "70",
    "color-mode": "roles",
    scheme: "ocean",
    "role-fill": ["storage=cross-hatch", "client=zigzag"],
    "role-edges": ["storage=sharp"],
  });
  assert.equal(style.roughness, 0);
  assert.equal(style.theme, "dark");
  assert.equal(style.strokeStyle, "dashed");
  assert.equal(style.opacity, 70);
  assert.deepEqual(style.roleFills, {
    storage: "cross-hatch",
    client: "zigzag",
  });
  assert.ok(style.darkRolePalette);
  for (const options of [
    { font: "missing" },
    { opacity: "NaN" },
    { padding: "" },
    { "role-fill": ["storage=invalid"] },
    { "role-edges": ["unknown=round"] },
  ])
    assert.throws(() => resolveOptions(options));
});

test("resolved configs roundtrip and flags override saved advanced settings", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "sketchuml-config-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const config = join(dir, "settings.json");
  const initial = resolveOptions({
    preset: "artist-dark",
    visual: "mixed",
    scale: "3",
    transparent: true,
  });
  const saved = { ...initial, preset: initial.preset.id };
  writeFileSync(config, JSON.stringify(saved));
  assert.deepEqual(
    JSON.parse(JSON.stringify(resolveOptions({ config }))),
    JSON.parse(JSON.stringify(initial)),
  );
  const changed = resolveOptions({
    config,
    visual: "soft",
    theme: "light",
    scheme: "forest",
    background: "opaque",
    scale: "1",
  });
  assert.equal(changed.style.theme, "light");
  assert.equal(changed.style.visual, "soft");
  assert.ok(changed.style.rolePalette);
  assert.equal(changed.transparent, false);
  assert.equal(changed.scale, 1);
  for (const value of [
    { typo: true },
    { style: { typo: true } },
    { transparent: "false" },
    { scale: "2" },
  ]) {
    writeFileSync(config, JSON.stringify(value));
    assert.throws(() => resolveOptions({ config }));
  }
});
