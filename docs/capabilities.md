---
title: "Capabilities and input"
description: "Capabilities and input for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Capabilities and input

## Explore rendered examples

Select a family to see its exported PNG and the command that produced it. Open the image for full resolution.

[family]

## Diagram families

The shared renderer covers class, sequence, use-case, component, deployment, activity and state diagrams through PlantUML layout and geometry interpretation. Reviewed examples live in `examples/`; syntax coverage lives in `tests/corpus/`. Support depends on both PlantUML syntax and geometry interpretation; do not assume every upstream PlantUML extension is supported.

## Input contract

Provide one UTF-8 diagram bounded by `@startuml` and `@enduml`, at most 32 KiB. File input uses a `.puml` extension; inline text and stdin are also accepted. Preprocessor directives, external resources, URL/file references and image loading are disabled. Keep definitions inline. This is intentionally a bounded local rendering workflow.

## Outputs

| Format | Use | Notes |
| --- | --- | --- |
| PNG | Documents, chat, presentations | Raster; scale 1, 2 or 3 |
| SVG | Websites and scalable documents | Standalone vector output |
| Excalidraw | Further manual editing | Editable scene JSON, not a raster screenshot |

Canvas transparency is independent of shape fills. Scale affects raster resolution rather than diagram semantics. Semantic role colors are inferred from declarations, diagram context and labels; they are not domain-specific annotations guaranteed to match every model.
