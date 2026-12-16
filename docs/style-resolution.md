---
title: "Style resolution"
description: "A palette change crosses three distinct stages. Trace values in order before changing paint code."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Style resolution

A palette change crosses three distinct stages. Trace values in order before changing paint code.

## Resolve inputs

The CLI builds a preset, adds presentation defaults, expands config visual defaults and merges explicit fields. A CLI visual then clears role shape maps. Explicit flags, scheme, custom palette and role assignments follow. Review the [order of precedence](configuration.md) and run `--print-config` to see the result. In the editor, see [which settings each action changes](advanced.md).

## Select a role

`src/semantic.ts` classifies an entity using the diagram family, declaration and visible name. `src/geometry/paint.ts` associates SVG groups with roles using adjusted source lines. Clusters and failure arrows have special rules. If the wrong group changes, inspect its declaration before changing the color map.

## Paint the shape

`src/visual.ts` resolves a role override before mixed-style defaults and global fill or corners. Outline can suppress ordinary fills. Soft blends the fill with the paper color. Bold blends it with the stroke color. As a result, the exported fill may differ from the hex value in the palette.

## Regression sequence

Start from [Orders](styling.md), switch to uniform, pick a neutral palette, return to roles and choose Ocean then Sunset. Verify that role maps change and neutral global colors are restored. Confirm the layout is reused and the scene is replaced. Run `node --test tests/color-mode.test.mjs tests/palettes.test.mjs tests/semantic.test.mjs`.
