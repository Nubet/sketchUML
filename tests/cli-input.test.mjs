import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readSource } from "../cli/input.mjs";
import { maxBytes } from "../src/plantuml/source.ts";

test("file and stdin reads enforce the UTF-8 byte limit", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "sketchuml-input-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const file = join(directory, "source.puml");
  const inputModule = new URL("../cli/input.mjs", import.meta.url).href;
  for (const size of [0, maxBytes - 1, maxBytes, maxBytes + 1, maxBytes * 8]) {
    const text = "é".repeat(Math.floor(size / 2)) + "x".repeat(size % 2);
    writeFileSync(file, text);
    const result = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { readSource } from ${JSON.stringify(inputModule)}; process.stdout.write(readSource('-'));`,
      ],
      { input: text, encoding: "utf8", timeout: 5000 },
    );
    if (size <= maxBytes) {
      assert.equal(readSource(file), text);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, text);
    } else {
      assert.throws(() => readSource(file), /32 KiB/);
      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stderr, /32 KiB/);
    }
  }
});

test(
  "named pipes are rejected without waiting for a writer",
  {
    skip: process.platform === "win32" ? "POSIX FIFO test" : false,
  },
  (t) => {
    const directory = mkdtempSync(join(tmpdir(), "sketchuml-fifo-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const file = join(directory, "source.puml");
    const setup = spawnSync("mkfifo", [file], { encoding: "utf8" });
    assert.equal(setup.status, 0, setup.stderr);
    const inputModule = new URL("../cli/input.mjs", import.meta.url).href;
    const result = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { readSource } from ${JSON.stringify(inputModule)}; readSource(${JSON.stringify(file)});`,
      ],
      { encoding: "utf8", timeout: 5000 },
    );
    assert.equal(result.error, undefined);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /regular file/);
  },
);
