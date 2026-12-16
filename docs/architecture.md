---
title: "Architecture"
description: "Architecture for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Architecture

## Rendering pipeline

PlantUML source ? validation/layout ? SVG geometry interpretation ? styled Excalidraw scene ? PNG/SVG/Excalidraw export.

| Location | Responsibility |
| --- | --- |
| scripts/render-diagram.mjs | Process arguments, source and output files, result envelopes |
| scripts/diagram-options.mjs | Configuration resolution, validation and option discovery |
| src/plantuml/ | Source restrictions and PlantUML/Viz.js layout |
| src/geometry/ | SVG geometry and semantic interpretation |
| src/styles.ts | Shared style contract, presets and rendering configuration |
| src/semantic.ts | Roles, color pairs and classification |
| src/visual.ts | Visual treatments, palettes and role textures |
| src/excalidraw/ | Scene construction and exports |
| src/pipeline.mjs | Shared layout/scene reuse |
| src/runtime/node.mjs | Node adapter and local runtime initialization |
| src/runtime/browser.mjs | Browser adapter |
| web/ | Static Next.js editor and worker integration |

Each pipeline caller retains one layout and scene. The layout key includes source and layout-affecting style options; the scene key includes full style. Palette changes rebuild the scene while reusing compatible layout. Export-only scale/transparency changes reuse scene geometry. Queued work checks cancellation and a failed task does not poison subsequent work.

Node initializes locally bundled dependencies; browser assets are built into the static application. No rendering backend is part of the production design. Legacy JVM/Chrome helpers under tests/helpers support historical baseline verification, not the normal CLI path.
