import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { planOutputs, writeOutput } from "../scripts/cli/output.mjs";

test("output policy protects source, config and concurrent writes", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "sketchuml-output-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const input = join(directory, "source.puml");
  const output = join(directory, "diagram.svg");
  writeFileSync(input, "source");
  assert.throws(() => planOutputs({ input, output: input, force: true }), {
    code: "OUTPUT_CONFLICT",
  });
  assert.throws(() => planOutputs({ input, output, "save-config": output }), {
    code: "OUTPUT_CONFLICT",
  });
  assert.throws(() => planOutputs({ input, output, "save-config": input }), {
    code: "OUTPUT_CONFLICT",
  });
  planOutputs({ input, output });
  writeFileSync(output, "concurrent");
  assert.throws(() => writeOutput(output, "new", false), {
    code: "OUTPUT_EXISTS",
  });
  assert.equal(readFileSync(output, "utf8"), "concurrent");
  writeOutput(output, "replacement", true);
  assert.equal(readFileSync(output, "utf8"), "replacement");
});
