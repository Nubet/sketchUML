---
title: "Browser editor"
description: "Browser editor for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Browser editor

The Next.js application is statically exported. Source rendering runs locally in the browser, with layout in a Web Worker; it does not call a rendering API.

## Workflow

1. Enter or edit PlantUML and wait for the latest preview.
2. Select a drawing preset, visual style and role palette.
3. Open Advanced Settings to customize fonts, line properties, colors, fills and corners.
4. Export the current result as PNG, SVG or Excalidraw.

Drawing roughness and font selection remain independent from visual styling. Uniform coloring disables semantic role colors; role coloring applies the chosen palette to inferred roles. Changing a palette should repaint the preview without redoing source layout. Stale or aborted edits must not replace the current result.

The preview uses SVG. Raster output is created for PNG download/copy. The CLI exposes the same DiagramStyle model, but its JSON configuration is a CLI contract: there is no documented browser JSON-import workflow.
