---
title: "Cache and cancellation"
description: "SketchUML caches the most recent layout and scene to avoid repeating work. This page explains which changes reuse those results and includes a small experiment you can run."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Cache and cancellation

SketchUML caches the most recent layout and scene to avoid repeating work. This page explains which changes reuse those results and includes a small experiment you can run.

[![Reuse decisions](/diagrams/architecture-cache.png)](/diagrams/architecture-cache.png)

## Instrument a pipeline

Save as `trace.mjs` in the repository root and run `node trace.mjs`. The callbacks count operations without invoking the real layout engine.

```js
import { createPipeline } from "./src/pipeline.mjs"
let layouts = 0
let scenes = 0
const pipeline = createPipeline({
  layout: async () => ++layouts,
  scene: async () => ++scenes,
  exportScene: async scene => scene
})
const input = { source: "A", style: { spacing: "normal" }, scale: 1 }
for (const patch of [{}, { scale: 2 }, { style: { ...input.style, opacity: 60 } }, { source: "B" }, { source: "A" }]) {
  Object.assign(input, patch)
  const { reused } = await pipeline.prepare(input)
  console.log(reused, layouts, scenes)
}
```

Expect counts 1/1, 1/1, 1/2, 2/3 and 3/4. The last A misses because only B remains. Separate CLI processes cannot share these slots.

## Handle stale results

The promise tail serializes preparation. A failed task rejects its original caller while the caught tail lets later tasks run. The signal is checked before work, after layout and after scene creation. Aborting does not guarantee synchronous interruption of the layout engine. An already completed layout may remain reusable even if its caller never receives a preview.

For a stale preview inspect the current input identity and pending state in [the editor](editing.md), then run `node --test tests/pipeline.test.mjs`.
