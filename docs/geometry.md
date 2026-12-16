---
title: "SVG geometry and labels"
description: "The layout SVG is an intermediate representation. The geometry adapter interprets its paths and text to build editable objects."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# SVG geometry and labels

The layout SVG is an intermediate representation. The geometry adapter interprets its paths and text to build editable objects.

[![Geometry adapter](/diagrams/architecture-geometry.png)](/diagrams/architecture-geometry.png)

## Identify the failing layer

1. Inspect `src/plantuml/layout.mjs` for the normalized diagram type and adjusted source line. Object and class layouts share CLASS.
2. In `src/geometry/svg.ts`, inspect the document passed to readGeometry. A parser error or unsupported element such as image, use, foreignObject, script, clipPath or mask stops conversion.
3. Check the extracted strokes, shapes and boundaries. The connect step associates endpoints before labels are placed. A correct path with a detached arrowhead points to a different problem from an incorrect input relation.
4. Compare measured text with occupied regions. Review label clearance and lifelines before changing a font to hide a collision.

## Separate surfaces from notation

The surface pass avoids repainting activations, control fills, message geometry, dashed outlines and lifelines as ordinary boxes. Semantic painting can further specialize the result. Class badges and dividers require separate treatment. For a missing fill, inspect both the shape category and the source declaration.

## Reproduce a defect

```sh
node scripts/render-diagram.mjs tests/corpus/class/repository.puml --output repository.excalidraw
node scripts/render-diagram.mjs tests/corpus/class/repository.puml --output repository.svg
node --test tests/geometry.test.mjs tests/curves.test.mjs
```

Compare the position of the signature in both exports. If the scene already contains the wrong position, investigate measurement or placement. If the scene is correct, inspect the exporter. Keep a reduced source with one failing relation for [regression tests](contributing.md).
