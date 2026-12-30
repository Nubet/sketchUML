import assert from "node:assert/strict";
import test from "node:test";
import { installGraphviz } from "../src/lib/shared.mjs";
import { SketchUMLError } from "../src/options.ts";

test("Graphviz bridge preserves compatible globals and rejects collisions", async () => {
  const previous = globalThis.Viz;
  try {
    globalThis.Viz = {};
    assert.throws(() => installGraphviz({}), SketchUMLError);
    const compatible = { instance: () => {} };
    globalThis.Viz = compatible;
    installGraphviz({});
    assert.equal(globalThis.Viz, compatible);
    delete globalThis.Viz;
    let attempts = 0;
    installGraphviz({
      instance() {
        if (++attempts === 1) throw Error("temporary failure");
        return "ready";
      },
    });
    await assert.rejects(globalThis.Viz.instance(), /temporary failure/);
    assert.equal(await globalThis.Viz.instance(), "ready");
    assert.equal(attempts, 2);
  } finally {
    if (previous === undefined) delete globalThis.Viz;
    else globalThis.Viz = previous;
  }
});
