---
title: "Visual styling"
description: "You can combine drawing presets, fill patterns, fonts and role colors to create different looks. This guide introduces those controls using the same Orders diagram, so you can compare their effects."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Visual styling

You can combine drawing presets, fill patterns, fonts and role colors to create different looks. This guide introduces those controls using the same Orders diagram, so you can compare their effects.

## Start with a reference diagram

```plantuml
@startuml
left to right direction
actor Customer
component "Orders API" as Orders
database "Order store" as Store
cloud "Payment provider" as Provider
Customer --> Orders
Orders --> Store
Orders --> Provider
@enduml
```

![Orders with default role colors](/diagrams/orders-orders.png)

Compare the same four elements throughout this guide. Keep the labels fixed while tuning the look. Changing a label can change the inferred role.

1. Choose a [drawing preset](presets.md) for line quality and theme.
2. Choose a [visual style](textures.md) to set the fill pattern and corner shape.
3. Pick [role colors](roles.md) or a [custom palette](palettes.md).
4. Refine [type and strokes](typography.md), [spacing](layout.md) and [dark exports](themes.md).

## Compare visual styles

Switch styles to see how fills and corners change on the same order system. Select the diagram to open the full PNG.

[visual]

## Independent controls

A drawing preset sets the line roughness and the light or dark theme. The visual style controls fills and corners. The palette assigns colors to roles. You can change the font, line width and line style independently at any time.

| Control | Values |
| --- | --- |
| Visual | classic, soft, outline, hatch, crosshatch, zigzag, mixed, bold |
| Scheme | classic, pastel, ocean, forest, sunset, earth, monochrome |
| Drawing | Architect, Artist, Cartoonist |
| Font | Excalifont, Nunito, Lilita One, Comic Shanns |
| Fill | solid, hachure, cross-hatch, zigzag |
| Corners | sharp, round |
| Roles | client, service, storage, external, boundary, error |

`mixed` uses role-specific textures, including hachure for storage and cross-hatch for external elements. Explicit role overrides take priority. Visual styles reset role fill/corner overrides when selected through the CLI; apply role overrides afterward.

## Compare role palettes

The soft style stays fixed. Follow the colors of the customer, API, database and payment provider as you switch schemes.

[scheme]

## Colors and themes

Global stroke, background and canvas colors use the Excalidraw palette exposed by `--list-options`. Role palette pairs accept six-digit hexadecimal colors. Light and dark role palettes are stored separately. Dark role pairs represent final display colors; avoid applying an extra dark filter in integrations.

Use both color and texture to distinguish roles. Keep labels readable at the intended export size. Switching between sharp and rounded corners leaves UML relationships unchanged. In uniform mode, you can still adjust shapes and textures even though all roles share the same colors.

## Per-role customization

```sh
npm run render:diagram -- docs/orders.puml --output orders.png --visual mixed --scheme forest --role-fill storage=cross-hatch --role-edges service=round
```

A role-specific fill is visible only if the diagram contains that role. To test the storage override above, look at the Order store cylinder.
