import assert from "node:assert/strict";
import test from "node:test";
import { resolveFamily } from "../src/geometry/editable/families/index.ts";

test("unknown diagram types cannot resolve inherited object properties", () => {
  const fallback = resolveFamily(undefined);
  for (const type of ["constructor", "__proto__", "toString", "UNKNOWN"]) {
    assert.equal(resolveFamily(type), fallback);
  }
});
