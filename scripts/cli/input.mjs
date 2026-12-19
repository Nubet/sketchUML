import { readFileSync, statSync } from "node:fs";
import { maxBytes } from "../../src/plantuml/source.ts";
export function readSource(input) {
  if (input === "-") return readFileSync(0, "utf8");
  const file = statSync(input);
  if (!file.isFile() || file.size > maxBytes)
    throw Error("Expected a regular file of at most 32 KiB.");
  return readFileSync(input, "utf8");
}
