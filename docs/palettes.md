---
title: "Role palettes and custom colors"
description: "Role palettes assign a fill and stroke color to each category of element. Choose a built-in palette or provide your own colors for selected roles."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Role palettes and custom colors

Role palettes assign a fill and stroke color to each category of element. Choose a built-in palette or provide your own colors for selected roles.

## Start with Ocean

[Compare the seven schemes](styling.md) with the visual style set to Soft. Check whether you can tell the two most similar colors apart in your diagram. For grayscale printing, try Mixed to give storage and external elements different fill patterns.

## Override two roles

Save this as `palette.json` or use the supplied `docs/palette.json`. Each pair is ordered fill first, stroke second. Both entries must be six-digit hexadecimal colors. Keys are lowercase role names.

```json
{
  "service": [
    "#e5dbff",
    "#6741d9"
  ],
  "storage": [
    "#d3f9d8",
    "#2b8a3e"
  ]
}
```

```sh
npm run render:diagram -- docs/orders.puml --output brand.png --scheme ocean --palette docs/palette.json --spacing wide --padding 24
```

![Ocean with custom API and storage colors](/diagrams/orders-brand.png)

The API uses violet and storage uses green. Client and external retain Ocean colors. A palette changes the color assigned to a role, never its membership. A visual can further blend the fill, so a pixel sample may differ from the input hex.

## Troubleshoot a missing color

1. Confirm semantic mode is on. The CLI rejects `--scheme` with uniform mode.
2. Check which theme is active. The light and dark maps are separate.
3. Choose Classic visual to rule out outline suppression or fill blending.
4. Check the [role inference rules](roles.md). A palette entry for an absent role has no visible effect.

Global ink and canvas values use the restricted Excalidraw catalog from `--list-options`. Role pairs accept custom hex values.
