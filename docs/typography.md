---
title: "Typography and strokes"
description: "Font, text size and line weight affect how easily a diagram can be read. This guide shows the available choices and explains how to keep labels and UML relationships clear."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Typography and strokes

Font, text size and line weight affect how easily a diagram can be read. This guide shows the available choices and explains how to keep labels and UML relationships clear.

## Choose a font

Use Excalifont for the default sketch, Nunito for a clean sans serif, Lilita One for bold labels or Comic Shanns for handwritten code labels. Quote multiword names in a shell.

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
