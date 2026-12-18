import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateOverrides } from "../src/elements/overrides.ts";
test("CLI discovers stable text IDs and exports measured edits across formats", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "text-edits-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const call = (...args) => {
    const run = spawnSync(
      process.execPath,
      ["scripts/render-diagram.mjs", ...args, "--json"],
      { encoding: "utf8" },
    );
    assert.equal(run.status, 0, run.stdout + run.stderr);
    return JSON.parse(run.stdout);
  };
  const before = call("docs/orders.puml", "--list-elements").elements;
  const label = before.find((l) => l.text === "Orders API");
  assert.equal(label.id, "entity:Orders:Orders%20API:0");
  const edits = join(dir, "edits.json");
  writeFileSync(
    edits,
    JSON.stringify({
      version: 1,
      elements: {
        [label.id]: { color: "#e03131", fontSize: 28 },
        missing: { color: "#000000" },
      },
    }),
  );
  const after = call(
    "docs/orders.puml",
    "--overrides",
    edits,
    "--list-elements",
  );
  assert.equal(after.elements.find((l) => l.id === label.id).fontSize, 28);
  assert.equal(after.warnings.length, 1);
  for (const format of ["png", "svg", "excalidraw"]) {
    const path = join(dir, "edited." + format);
    call("docs/orders.puml", "--overrides", edits, "--output", path);
    const data = readFileSync(path);
    assert.ok(data.length > 100);
    if (format === "excalidraw") {
      const text = JSON.parse(data).elements.find(
        (e) => e.text === "Orders API",
      );
      assert.equal(text.strokeColor, "#e03131");
      assert.equal(text.fontSize, 28);
      assert.ok(text.width > 100);
    }
    if (format === "svg") assert.match(data.toString(), /fill="#e03131"/);
  }
});
test("override validation rejects invalid fields and values", () => {
  for (const patch of [
    { fontSize: 0 },
    { fontSize: 100 },
    { color: "red" },
    { fontSize: 8.5 },
    { text: "replace" },
  ])
    assert.throws(() =>
      validateOverrides({ version: 1, elements: { x: patch } }),
    );
  validateOverrides({
    version: 1,
    elements: { x: { fontSize: 28, color: "#e03131" } },
  });
});
