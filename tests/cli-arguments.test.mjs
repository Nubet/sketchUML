import test from "node:test";
import assert from "node:assert/strict";
import { parseCommand } from "../scripts/cli/arguments.mjs";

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
