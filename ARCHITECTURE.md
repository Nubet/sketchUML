# Renderer migration

## Existing pipeline

CLI reads PlantUML, validates it, invokes the pinned JVM engine (1.2026.10),
then exports through Excalidraw in a Playwright-controlled Chrome instance.
Web posts to a loopback-only API, which serializes work through a persistent
Node child running the same pipeline. Only the last layout is cached.

Shared logic already includes presets, source validation, geometry conversion,
semantic colors and deterministic scene seeds. Geometry currently depends on
DOM SVG constructors and a global canvas for text measurement. Export depends
on DOM, font loading and FileReader. These are runtime responsibilities.

The migration must retain geometry and styling while replacing layout and
export runtime dependencies. Preview and file export should be separate.

## Baseline

`npm test`: 33 passing tests on Windows / Node 24.16.0.
The historical corpus check requires Chrome 158.0.8127.108; installed Chrome
159.0.8154.107 causes its environment guard to fail. Historical snapshots are
preserved. `node scripts/migration-baseline.mjs` captures all 80 current JVM
layouts and exports separately under `.cache/migration-baseline`.

## Candidate runtimes

`@plantuml/core@1.2026.10` matches the current JVM release and exposes queued
callback-based `renderToString`. It includes JS and experimental Wasm builds
and Viz.js; no external rendering service is required. The JS build itself
does not introduce a Web Worker. Its queue must be hosted appropriately.

Excalidraw 0.18.0-0d9da45 supports `exportScene.config.environment`, including
canvas, image, path, document, metrics and font-loading overrides. This is
confirmed in the installed declarations, not inferred from upstream master.

## Implemented pipeline

```text
CLI arguments / files / stdin        React editor
            |                           |
       runtime-node                runtime-browser
            |                           |
            +---- source validation ----+
                           |
                 TeaVM headless PlantUML
                    Viz.js / Graphviz WASM
                           |
                 SVG geometry extraction
                           |
                styled Excalidraw scene
                           |
                format-specific export
```

`src/pipeline.mjs` retains one layout and one scene per caller. Layout keys
contain source plus geometry-affecting settings (hierarchy, spacing, routing).
Scene keys add styling; scale and transparency are applied during export.
Cancellation skips obsolete queued work and prevents old results being shown.
`src/geometry/` takes parsing and text-measurement capabilities explicitly.
Affine transforms and SVG point parsing preserve SVG float precision, retaining
the six historical PNG regression checks without modifying their snapshots.

Browser layout runs in a dedicated module worker; the headless engine's async
callbacks do not themselves isolate CPU work in a browser Web Worker. The same
engine runs directly in Node. Viz initialization is reused in both runtimes.
The browser hosts all dependencies and fonts locally. CLI uses native Canvas,
linkedom and Excalidraw's export environment, with local WOFF2 registration and
embedding. Small compatibility globals required by Excalidraw's editor barrel
and detached background debounce timers are confined to the Node adapter.

## Engine decision

Both official packages were tested at PlantUML 1.2026.10. The browser-specific
`@plantuml/core` SVG omits diagram-type metadata and represents actor geometry
differently: after restoring metadata, the existing actor-route checks fail
for all ten Use Case cases. The headless engine from
`@plantuml/mcp-js/engine.js` retains compatible SVG grouping and passes 80/80
geometry checks. Its callback also reports the diagram type, allowing a small
normalization step. Injected layout settings have their source-line offsets
removed before semantic styling and error reporting.

Both runtimes therefore import the **same headless engine**. No MCP server,
transport or SDK is executed. The published engine lives inside the MCP npm
package, whose SDK remains an unused transitive installation dependency.
Vendoring its 16 MB generated source was avoided. `@plantuml/core` remains a
development dependency for the compatibility probe only.

Viz.js is the production layout engine because the full corpus was validated
with it. A direct Smetana class-layout probe also succeeded; it was not promoted
to the default without equivalent corpus coverage.

Upstream references:
- [PlantUML](https://github.com/plantuml/plantuml)
- [Browser engine](https://www.npmjs.com/package/@plantuml/core)
- [Headless engine](https://github.com/plantuml/plantuml/tree/master/plantuml-mcp-js)
- [Browser playground](https://plantuml.github.io/plantuml/js-plantuml/index.html)
- [Excalidraw changelog](https://github.com/excalidraw/excalidraw/blob/master/packages/excalidraw/CHANGELOG.md)

## Verification and limits

- 36 unit and regression tests pass, including original geometry/style checks.
- 80/80 Node cases pass geometry checks and match JVM baseline labels and
  counts of entities, links, messages and lifelines. Decorative class badges
  are normalized because JVM draws glyph paths while TeaVM emits text.
- All eight families pass: Class, Use Case, Sequence, Activity, State,
  Component, Deployment and Object (ten cases each).
- 80/80 static browser cases export SVG and PNG with external requests blocked.
  Rapid editor updates retain the newest preview. All six presets and four
  public fonts pass Polish-text and transparent-export checks in both runtimes.
- 80 SVG/PNG pairs pass browser visual comparison with native PNG exports;
  natural Canvas/font raster differences are allowed, missing geometry is not.
- A separate `npm ci --omit=dev` installation renders successfully without
  Playwright installed. Node exports also pass with network fetch disabled.
- `npm run build:web` produces only static routes in `web/out`; no API or
  server functions remain. Vercel deployment itself was not performed.

Measurements and per-asset sizes are recorded in `tests/runtime/report.json`.
They are local Windows / Chrome 159 measurements, not network delivery SLAs.
The complete static site is approximately 42 MB, including Monaco and all
font subsets; the renderer assets account for approximately 26 MB. Optional
font assets are fetched as needed rather than all at page startup.

The historical pixel harness remains frozen under `tests/helpers/`; it guards
the old dependency lock and Chrome 158 environment and is not the migrated
corpus test. Historical snapshots were not replaced for platform drift.
Java/Chrome code is only used by these development checks and reviewed-example
generation. Production has no child process renderer, HTTP API or server queue.

Node embeds full local font faces, making SVGs larger than browser exports.
Browser font subsetting currently falls back to the main thread because the
installed Excalidraw worker wrapper expects a separate bundler chunk. PlantUML
layout remains isolated in its worker. Native Canvas was tested on Windows;
other supported native package platforms still need their own CI coverage.
The CLI is locally executable but has not been published to npm.
