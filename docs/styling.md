---
title: "Visual styling"
description: "Visual styling for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Visual styling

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
2. Select a [surface treatment](textures.md) for texture and corners.
3. Pick [role colors](roles.md) or a [custom palette](palettes.md).
4. Refine [type and strokes](typography.md), [spacing](layout.md) and [dark exports](themes.md).

## Compare visual styles

Switch styles to see how fills and corners change on the same order system. Select the diagram to open the full PNG.

[visual]

## Independent controls

A drawing preset selects roughness and light/dark theme. Visual styles select an appearance treatment; schemes select semantic colors. Font, line width and line style can be adjusted independently after selecting a preset.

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

Use both color and texture to distinguish roles. Keep labels readable at the intended export size. Sharp versus rounded corners communicates a different appearance without changing UML relations. Uniform mode disables role pigment, while shape and texture controls remain available.

## Per-role customization

```sh
npm run render:diagram -- docs/orders.puml --output orders.png --visual mixed --scheme forest --role-fill storage=cross-hatch --role-edges service=round
```

Roles are inferred, so a sequence diagram may not exhibit the same role texture variety as a component diagram. Use a representative source when comparing styles.
