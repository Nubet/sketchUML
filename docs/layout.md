---
title: "Spacing and routing"
description: "Change spacing when labels compete with nearby nodes. Change padding when the drawing sits too close to the exported edge."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Spacing and routing

Change spacing when labels compete with nearby nodes. Change padding when the drawing sits too close to the exported edge.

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
