---
title: "Capabilities and input"
description: "SketchUML renders several PlantUML diagram types and exports PNG, SVG and editable Excalidraw files. Browse the examples below to choose a diagram type, then check the input and output requirements."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Capabilities and input

SketchUML renders several PlantUML diagram types and exports PNG, SVG and editable Excalidraw files. Browse the examples below to choose a diagram type, then check the input and output requirements.

## Explore rendered examples

Select a family to see its exported PNG and the command that produced it. Open the image for full resolution.

[family]

## Choose a question

- [Sequence diagrams](sequence.md) — Show who sends a message and when the reply arrives. Read time from top to bottom.
- [Class diagrams](class.md) — Describe types and dependencies before tracking any individual objects.
- [Component diagrams](component.md) — Map responsibilities and contracts between parts of an application.
- [Deployment diagrams](deployment.md) — Show where an artifact runs and which network boundaries a request crosses.
- [Activity diagrams](activity.md) — Use activities when the question is which step runs next after a decision.
- [State diagrams](state.md) — Track the lifecycle of one entity across events. Each named node describes a condition that can persist.
- [Object diagrams](object.md) — Illustrate a concrete snapshot when type definitions alone cannot explain a relationship.
- [Use case diagrams](use-case.md) — Describe which goals each actor can pursue without specifying an implementation.

## Diagram families

The shared renderer covers class, sequence, use-case, component, deployment, activity, object and state diagrams through PlantUML layout and geometry interpretation. Reviewed examples live in `examples/`; syntax coverage lives in `tests/corpus/`. Support depends on both PlantUML syntax and geometry interpretation; do not assume every upstream PlantUML extension is supported.

## Input contract

Start with `@startuml` and end with `@enduml`. Each input must contain one UTF-8 diagram of up to 32 KiB. The CLI accepts a `.puml` file, inline text or stdin. Include all definitions in the diagram itself. The renderer blocks preprocessor directives, external resources, URLs, file references and embedded images.

## Outputs

| Format | Use | Notes |
| --- | --- | --- |
| PNG | Documents, chat, presentations | Raster; scale 1, 2 or 3 |
| SVG | Websites and scalable documents | Standalone vector output |
| Excalidraw | Further manual editing | Editable scene JSON, not a raster screenshot |

Canvas transparency is independent of shape fills. Scale affects raster resolution rather than diagram semantics. Semantic role colors are inferred from declarations, diagram context and labels; they are not domain-specific annotations guaranteed to match every model.

## Check compatibility

Read [syntax and limits](limitations.md) before importing a large file. For format-specific limits see [export and transparency](export.md).
