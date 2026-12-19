import test from "node:test";
import assert from "node:assert/strict";
import { parseCommand } from "../cli/arguments.mjs";

test("file options reject explicitly empty paths before resolving settings", () => {
  for (const option of ["config", "overrides", "save-config"])
    for (const operand of [[`--${option}=`], [`--${option}`, ""]])
      assert.throws(
        () => parseCommand([...operand, "--print-config"]),
        new RegExp(`--${option} requires a nonempty file path`),
      );
  assert.ok(parseCommand(["--print-config"]).style);
});

test("check rejects explicitly empty destinations and nonvalidating modes", () => {
  for (const flags of [
    ["-o", ""],
    ["--save-config="],
    ["--print-config"],
    ["--help"],
    ["--list-options"],
    ["--list-presets"],
  ])
    assert.throws(
      () =>
        parseCommand([
          "--check",
          "--source",
          "@startuml\nA -> B\n@enduml",
          ...flags,
        ]),
      /cannot be combined/,
    );
});
