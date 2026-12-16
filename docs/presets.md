---
title: "Drawing presets"
description: "Set the amount of wobble first. A preset combines one of three drawing levels with a light or dark diagram theme."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Drawing presets

Set the amount of wobble first. A preset combines one of three drawing levels with a light or dark diagram theme.

| Drawing | Roughness | Light / dark IDs | Good starting point |
| --- | --- | --- | --- |
| Architect | 0 | architect-light / architect-dark | Dense class compartments |
| Artist | 1 | artist-light / artist-dark | Technical walkthroughs |
| Cartoonist | 2 | cartoonist-light / cartoonist-dark | Informal design sessions |

## Reproduce the architecture illustrations

![Orders with Comic Shanns and cross-hatched shapes](/diagrams/orders-house.png)

```sh
npm run render:diagram -- docs/orders.puml --output house.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns"
```

Artist Light controls line quality and the diagram theme. Crosshatch sets the texture and round corners on eligible rectangles. Classic selects the original role palette. Comic Shanns changes the text. Remove one option at a time to see what it contributes.

## Keep your adjustments

Selecting a preset in the editor preserves custom font, visual and role settings. Use Advanced Settings → Reset all to start clean with the active drawing and theme. The CLI starts each invocation from defaults unless you load a config. A saved config may already specify roughness and theme, so review [resolution order](configuration.md) before replacing its preset.
