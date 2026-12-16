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

Provide one UTF-8 diagram bounded by `@startuml` and `@enduml`, at most 32 KiB. File input uses a `.puml` extension; inline text and stdin are also accepted. Preprocessor directives, external resources, URL/file references and image loading are disabled. Keep definitions inline. This is intentionally a bounded local rendering workflow.

## Outputs

| Format | Use | Notes |
| --- | --- | --- |
| PNG | Documents, chat, presentations | Raster; scale 1, 2 or 3 |
| SVG | Websites and scalable documents | Standalone vector output |
| Excalidraw | Further manual editing | Editable scene JSON, not a raster screenshot |

Canvas transparency is independent of shape fills. Scale affects raster resolution rather than diagram semantics. Semantic role colors are inferred from declarations, diagram context and labels; they are not domain-specific annotations guaranteed to match every model.

## Check compatibility

Read [syntax and limits](limitations.md) before importing a large file. For format-specific limits see [export and transparency](export.md).
