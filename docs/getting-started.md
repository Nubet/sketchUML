---
title: "Installation and first render"
description: "Installation and first render for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Installation and first render

## Requirements

Install Node.js 24.16 or newer and npm. Run commands from the repository root unless stated otherwise.

```sh
npm ci
npm run render:diagram -- examples/sequence/source.puml --output .cache/sequence.png
```

Dependencies include the TeaVM PlantUML engine, Viz.js WASM, Canvas and fonts. After installation rendering works offline. Production CLI rendering needs no Java, Chrome, native Graphviz, frontend build or local server. The renderer bundles runtime assets in writable `.cache/runtime/`.

![Payment verification rendered by the first command](/diagrams/sequence.png)

## Your first source

Save this as `hello.puml`:

```plantuml
@startuml
Alice -> Bob: Hello
Bob --> Alice: Ready
@enduml
```

```sh
npm run render:diagram -- hello.puml --output hello.svg
npm run render:diagram -- hello.puml --output hello.excalidraw
```

SVG is a standalone vector export; Excalidraw output can be opened in Excalidraw for editing. PNG defaults to scale 2. Missing output directories are created and existing output files are replaced.

## Calling from another repository

Invoke Node with the absolute path to `scripts/render-diagram.mjs`. Input, output, palette and configuration paths resolve against the calling directory. Installation remains in the SketchUML checkout. The package declares a local `sketchuml` executable for linked installations.
