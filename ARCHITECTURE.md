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
