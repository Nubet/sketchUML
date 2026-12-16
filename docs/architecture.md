---
title: "Architecture"
description: "Trace browser and CLI requests through layout, caching, geometry and export."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Architecture

Changing the palette can update the preview while `reused` stays `true`. That flag tells you SketchUML reused the **layout**. PlantUML first computes the layout as SVG. SketchUML uses that geometry to build an **editable Excalidraw scene**, then exports the scene in the requested format. Even an SVG download comes from the scene.

The diagrams below trace calls in the implementation. Each links to its editable PlantUML source. Select an image to inspect the full export.

## Browser | From keystroke to preview

[![Sequence of calls from useRender through the worker and scene exporter](/diagrams/architecture-browser.png)](/diagrams/architecture-browser.png)

[Browser sequence source](/architecture/browser.puml)

Start in `web/lib/useRender.ts`. An edit schedules a render after 450 ms. Manual refresh schedules it with zero delay. Cleanup clears the timer and aborts the previous signal. The hook keeps the last successful input and result together, so a failed edit can coexist with an older preview. Check the current error and pending state before trusting the image.

1. `loadRenderer()` shares a promise for the dynamic import of `/renderer/index.js`. An import failure clears that promise so a later attempt can retry.
2. In `src/runtime/browser.mjs`, `render(input, signal)` calls the module's single pipeline. Only a layout miss sends work to `/renderer/layout-worker.js`. The main thread posts an ID, source and style. A pending map matches the reply to its promise.
3. A syntax error rejects the matching request with its line number. A worker crash rejects all pending requests, terminates the worker and clears its reference. The next layout creates another worker.
4. Scene creation runs on the browser thread. It loads the requested font and checks `document.fonts` before measuring text. A missing font fails here even if layout succeeded.
5. The adapter exports SVG, checks cancellation and returns the preview plus an export function that captures the scene and input. SVG download wraps the existing markup in a Blob. PNG and editable JSON are produced on demand.

**When a second edit arrives during layout**, the worker can finish the first job. Aborting the hook does not terminate the worker. The pipeline can retain the finished layout before its next abort check. The hook checks again before publishing, preventing a late result from replacing a newer edit.

## Pipeline | Which work runs again?

[![Activity diagram of the two cache decisions and abort checks](/diagrams/architecture-cache.png)](/diagrams/architecture-cache.png)

[Cache decision source](/architecture/cache.puml)

In `src/pipeline.mjs`, each call to `createPipeline` owns one retained layout and one retained scene. The following expressions show the keys used inside `prepare`.

```js
const key = JSON.stringify([input.source, layoutOptions(input.style)]);
const nextSceneKey = JSON.stringify([key, input.style]);
```

| Change on the same pipeline | Layout | Scene | Reason |
| --- | --- | --- | --- |
| Edit a message or declaration | Rebuild | Rebuild | Source participates in both keys |
| Change spacing, hierarchy or routing | Rebuild if options differ | Rebuild | Generated layout parameters may change |
| Change palette, font, fill or roughness | Reuse | Rebuild | Full style participates in the scene key |
| Change outer padding | Reuse | Rebuild | Padding belongs to style even though export uses it |
| Change PNG scale or transparency | Reuse | Reuse | Both live outside style |
| Download another format from the preview | Skip prepare | Use captured scene | The result already owns the scene |

Each pipeline caches only the most recent layout. If A and B have different layout keys, rendering A, then B, then A again requires three layout calculations. A promise chain serializes preparation. The original task propagates its failure to the caller while a caught promise becomes the queue tail, allowing later jobs to run.

## Layout | Mapping engine output back to source

`src/plantuml/layout.mjs` validates the original input with `sourceError` before injecting layout settings. For wide spacing, for example, it emits `nodesep 60`, `ranksep 85`, `padding 12` and `sequenceMessageSpacing 12` as skin parameters after the opening line. This inner spacing is independent of the export margin.

The TeaVM engine calls back with JSON. The adapter subtracts the injected line count from syntax errors and SVG source references. It also adds a normalized diagram type to the root SVG. Class and object diagrams both use CLASS. If role colors attach to the wrong declaration, inspect the adjusted source references before changing the palette.

The layout guard rejects SVG longer than 1,000,000 characters or more than 1,500 counted text, rectangle, path, polygon, line and ellipse nodes. Reducing PNG scale cannot fix a failure at this stage.

## Geometry | Turning SVG into editable objects

[![Activity diagram of geometry extraction, routing, label clearance and scene creation](/diagrams/architecture-geometry.png)](/diagrams/architecture-geometry.png)

[Geometry activity source](/architecture/geometry.puml)

`createScene` in `src/excalidraw/scene.js` resolves a scale-one render configuration. With semantic coloring enabled it attaches the original source lines. Then `adapt` in `src/geometry/svg.ts` performs the conversion.

- **Relations**. `readGeometry` extracts strokes, shapes and boundaries. `connect` associates relation geometry with endpoints before label placement.
- **Color and text**. `semanticPaint` interprets the annotated document. `labels` uses the runtime's text measurement context and returns both text elements and occupied regions.
- **Clearance**. Only automatic routing calls `simplifyRoutes` with shapes and occupied regions. Hierarchy independently controls `clearLifelines`, which leaves space for text.
- **Element order**. The adapter orders primitives and appends labels. `convertToExcalidrawElements` expands the skeletons. Each element receives a deterministic seed from its index. Reordering elements can change the sketch strokes even with unchanged coordinates.

## Node | From arguments to a file

[![Sequence diagram showing CLI configuration, runtime initialization and output](/diagrams/architecture-node.png)](/diagrams/architecture-node.png)

[CLI sequence source](/architecture/node.puml)

`scripts/render-diagram.mjs` resolves settings before reading diagram input. Discovery and configuration inspection return early. A render creates a Node adapter, prepares the scene, exports the selected format and writes the file. The optional saved configuration is written afterward. If that final write fails, the diagram may already exist even though the command reports an output error.

`src/runtime/node.mjs` shares initialization within one process. It registers local WOFF2 fonts, builds the scene bundle under `.cache/runtime/`, uses linkedom for SVG parsing and native Canvas for measurement. Viz.js initializes lazily. Each call to `createNodeRenderer()` still creates a fresh pipeline. Separate CLI invocations cannot reuse a previous process's layout.

## Export | Where failures diverge

| Target | Implementation detail | Debugging implication |
| --- | --- | --- |
| Editable scene | Serializes version 2 JSON with elements, app state and files before image bounds checks | Inspect the element geometry independently of rasterization |
| SVG | Uses scale one, checks encoded bytes and normalizes mask IDs | Compare SVG when tracking geometry across runs |
| PNG | Multiplies padded bounds by scale and checks Blob size | Moving from scale 2 to 3 multiplies pixel area by 2.25 |

Image dimensions must be positive and at most 12,000 per axis, with at most 16 million pixels and 12 million encoded bytes. Semantic scenes use the light export theme because their display colors are already resolved. For a dark color mismatch, check `renderConfig` and the selected role palette before applying a second color transform.

## Reproduce a trace

Run this from the checkout to regenerate the browser diagram. The same command works with any of the four linked sources.

```sh
npm run render:diagram -- web/public/architecture/browser.puml --output browser.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns"
```

Run `node scripts/render-docs.mjs` to refresh all published examples. For regression checks, start with `tests/color-mode.test.mjs` for palette changes and `tests/cli.test.mjs` for file handling. See [development and deployment](development.md) for runtime and visual checks.

## Implementation guides

[Runtime adapters](pipeline.md) · [Geometry and labels](geometry.md) · [Cache experiment](caching.md) · [Style resolution](style-resolution.md) · [Contribution checklist](contributing.md)
