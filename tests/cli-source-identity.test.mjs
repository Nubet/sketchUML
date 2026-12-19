import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execute } from "../cli/execute.mjs";

test("output planning protects the file read before its pathname was replaced", async (t) => {
  const directory = fs.mkdtempSync(join(tmpdir(), "sketchuml-read-identity-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const input = join(directory, "source.puml");
  const output = join(directory, "original.svg");
  const source = "@startuml\nA -> B: Original\n@enduml";
  fs.writeFileSync(input, source);
  const originalRead = fs.readSync;
  let changed = false;
  const mock = t.mock.method(fs, "readSync", (...args) => {
    const count = originalRead(...args);
    if (count && !changed) {
      changed = true;
      fs.renameSync(input, output);
      fs.writeFileSync(input, "@startuml\nA -> B: Replacement\n@enduml");
    }
    return count;
  });
  const reports = [];
  t.mock.method(console, "log", (value) => reports.push(JSON.parse(value)));
  syncBuiltinESMExports();
  try {
    assert.equal(
      await execute([input, "-o", output, "--force", "--json"], {
        createRenderer() {
          assert.fail("Source changes must be rejected before rendering");
        },
      }),
      1,
    );
    assert.equal(reports[0].error.code, "OUTPUT_CONFLICT");
    assert.equal(fs.readFileSync(output, "utf8"), source);
  } finally {
    mock.mock.restore();
    syncBuiltinESMExports();
  }
});
