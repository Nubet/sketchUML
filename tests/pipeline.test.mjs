import test from "node:test";
import assert from "node:assert/strict";
import { createPipeline } from "../src/pipeline.mjs";
test("pipeline reuses layout for color and scene for export scale", async () => {
  let layouts = 0,
    scenes = 0;
  const pipeline = createPipeline({
    layout: async () => ++layouts,
    scene: async () => ++scenes,
    exportScene: async (scene) => scene,
  });
  const input = {
    source: "source",
    style: { roughness: 1 },
    scale: 1,
    transparent: false,
  };
  await pipeline.prepare(input);
  await pipeline.prepare({ ...input, style: { roughness: 2 } });
  assert.equal(layouts, 1);
  assert.equal(scenes, 2);
  await pipeline.prepare({
    ...input,
    style: { roughness: 2 },
    scale: 3,
    transparent: true,
  });
  assert.equal(scenes, 2);
  await pipeline.prepare({ ...input, style: { spacing: "wide" } });
  assert.equal(layouts, 2);
});
