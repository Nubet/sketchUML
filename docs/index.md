---
title: "SketchUML documentation"
description: "SketchUML documentation for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# SketchUML documentation

SketchUML converts PlantUML into hand-drawn diagrams through a shared local renderer. Use the command line for automation or the browser editor for interactive authoring. Export PNG, standalone SVG, or editable Excalidraw scenes.

## Render your first diagram

From the project root with Node.js 24.16 or newer

```sh
npm ci
npm run render:diagram -- examples/sequence/source.puml --output diagram.png
```

![Payment verification](/diagrams/sequence.png)

## Start here

- [Installation and first render](getting-started.md)
- [Capabilities and supported input](capabilities.md)
- [Browser editor](web-editor.md)
- [Visual styling](styling.md)
- [CLI reference](cli.md)
- [Configuration reference](configuration.md)
- [Recipes](recipes.md)
- [Agent integration](agents.md)
- [Architecture](architecture.md)
- [Development and deployment](development.md)
- [Troubleshooting](troubleshooting.md)

Documentation describes the checked-in implementation, not a hosted API. The project is not currently published as an npm package.

## Choose a workflow

[Use the editor](web-editor.md) for a one-off export. [Install the CLI](getting-started.md) for reproducible builds. [Trace the pipeline](architecture.md) before changing how diagrams render.
