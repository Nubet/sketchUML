---
title: "Typography and strokes"
description: "Adjust the text at the size where readers will see the diagram. Export scale increases raster resolution without changing the proportion of labels to shapes."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Typography and strokes

Adjust the text at the size where readers will see the diagram. Export scale increases raster resolution without changing the proportion of labels to shapes.

## Choose a font

Use Excalifont for the default sketch, Nunito for a quieter sans serif, Lilita One for heavy labels or Comic Shanns for a handwritten code feel. Quote multiword names in a shell.

![Nunito on a Soft Pastel diagram](/diagrams/orders-friendly.png)

```sh
npm run render:diagram -- docs/orders.puml --output friendly.png --visual soft --scheme pastel --font Nunito
```

## Tune a dense diagram

```sh
npm run render:diagram -- tests/corpus/class/repository.puml --output repository.svg --font "Comic Shanns" --font-size 16 --stroke-width 1 --stroke-style solid --hierarchy off
```

Compare the method signature with the class title. Turning hierarchy off removes typographic emphasis. Try sizes 16, 20, 28 and 36. For long signatures shorten the visible name before increasing scale. Recheck compartment boundaries after changing fonts.

## Preserve relationship meaning

Stroke widths are 1, 2, 4 and 8. Global styles are solid, dashed and dotted. Check that UML dependencies remain distinguishable from ordinary associations. Message arrows and fine details can receive their own width and roughness. For dense graphs try [wide spacing](layout.md) before thickening lines.
