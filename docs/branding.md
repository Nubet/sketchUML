---
title: "Project branding"
description: "Create a shared style from one reviewed reference drawing. Keep the preset, colors and font constant when the source changes."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Project branding

Create a shared style from one reviewed reference drawing. Keep the preset, colors and font constant when the source changes.

## Make the reference

```sh
npm run render:diagram -- docs/orders.puml --output house.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns"
```

![Reference look for application code diagrams](/diagrams/orders-house.png)

## Freeze and replay

```sh
node scripts/render-diagram.mjs docs/orders.puml --output orders.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns" --save-config team.json
node scripts/render-diagram.mjs tests/corpus/component/layers.puml --output services.svg --config team.json
```

The second command uses the same resolved settings on a different model. Store team.json with the sources. A full config can contain explicit theme values. Use `--theme dark` to override them intentionally.

## Change a subset

```sh
npm run render:diagram -- docs/orders.puml --output brand.png --scheme ocean --palette docs/palette.json --spacing wide --padding 24
```

![Two custom role pairs over Ocean](/diagrams/orders-brand.png)

This variation applies [two custom pairs](palettes.md) and increases spacing and padding. Compare the customer and provider against your target background. Check the result again in grayscale before using it as a print template.
