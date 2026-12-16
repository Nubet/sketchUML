---
title: "Light and dark themes"
description: "The editor theme changes the workspace. The diagram theme controls the exported appearance. Switch the latter under Advanced Settings → Colors."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Light and dark themes

The editor theme changes the workspace. The diagram theme controls the exported appearance. Switch the latter under Advanced Settings → Colors.

## Dark canvas

![Dark diagram on its own canvas](/diagrams/orders-dark.png)

```sh
npm run render:diagram -- docs/orders.puml --output dark.png --preset artist-dark
```

The dark palette stores final display colors. A second inversion in a host page can change both contrast and role meaning. Check the exported image against the actual destination.

## White documents

![Dark fills with paper ink on the white page](/diagrams/orders-paper.png)

```sh
npm run render:diagram -- docs/orders.puml --output paper.png --preset artist-dark --transparent --paper-ink
```

Paper ink keeps dark role fills and adjusts ink for a light page. It requires a dark diagram, role coloring and transparent export. Transparency removes the canvas. Filled objects remain visible. For a dark page, compare the ordinary dark export first.

[Choose a file format](capabilities.md) or [customize both palettes](configuration.md).
