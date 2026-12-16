---
title: "Spacing and routing"
description: "Spacing, routing and padding control how much room a diagram uses and how its connections are drawn. The examples below show when to adjust each setting."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Spacing and routing

Spacing, routing and padding control how much room a diagram uses and how its connections are drawn. The examples below show when to adjust each setting.

## Compare routes

![Normal spacing and automatic routing](/diagrams/orders-orders.png)

![Wide spacing with polyline routing](/diagrams/orders-wide.png)

```sh
npm run render:diagram -- docs/orders.puml --output wide.png --spacing wide --routing polyline
```

Try `--spacing compact`, `normal` and `wide` with routing fixed. Next compare `--routing auto` with `polyline`. PlantUML controls layout, so a simple edge may follow the same path in both renders.

## Change direction

In the [Orders example](styling.md), remove `left to right direction` to use the engine default. Review arrowheads after the change. Routing cannot reverse a relationship or fix an incorrect alias.

## Fit a page

Set `--padding 0` for a tight crop or `--padding 24` for extra margin. The maximum is 128. Padding contributes to exported bounds. It cannot separate two overlapping labels inside the drawing. Check [export limits](export.md) before raising scale.
