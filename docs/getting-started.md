---
title: "Installation and first render"
description: "This guide walks you through installing SketchUML and exporting your first diagram from the command line. To work interactively, see the browser editor guide."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Installation and first render

This guide walks you through installing SketchUML and exporting your first diagram from the command line. To work interactively, see the browser editor guide.

## Requirements

Install Node.js 24.16 or newer and npm. Run commands from the repository root unless stated otherwise.

## Get a local checkout

Run the commands below from the directory where you want to clone SketchUML. If you already have a local copy, just run `npm ci` in the repository root.

```sh
git clone https://github.com/Nubet/sketchUML.git
cd sketchUML
node --version
npm ci
```

For the interactive editor, also run `npm ci --prefix web` and `npm run dev:web`. Follow the URL printed by Next.js. The first page load uses local renderer assets built by the predev step.

## Render a sample

```sh
npm run render:diagram -- examples/sequence/source.puml --output .cache/sequence.png
```

Dependencies include the TeaVM PlantUML engine, Viz.js WASM, Canvas and fonts. Once installed, the CLI works offline without Java, Chrome, a native Graphviz installation, a frontend build or a local server. The renderer loads its prebuilt scene from `dist/scene.mjs` and does not write to the installation directory. `npm ci` builds the scene; after updating a checkout with dependencies already installed, run `npm run build:cli` before invoking Node directly.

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

SVG is a standalone vector export; Excalidraw output can be opened in Excalidraw for editing. PNG defaults to scale 2. Missing output directories are created. Existing output files are protected; use `--force` for an intentional rerender:

```sh
npm run render:diagram -- hello.puml --output hello.svg --force
```

## Calling from another repository

Invoke Node with the absolute path to `scripts/render-diagram.mjs`. Input, output, palette and configuration paths resolve against the calling directory. Installation remains in the SketchUML checkout. The package declares a local `sketchuml` executable for linked installations.

## Check the result

Open the sequence PNG. Customer should receive confirmation only after Bank replies to Store. In a copy of the sequence source, change Approved to Declined and render again. The confirmation still appears because PlantUML describes the messages you wrote. To model different outcomes use an alternative fragment.

> **Tip** Keep the .puml file in version control. Editing an exported scene does not update the source.
