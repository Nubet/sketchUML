---
title: "Fill patterns and corners"
description: "Fill patterns and corner shapes help distinguish elements and give a diagram its visual style. Compare the available styles below, then follow an example that changes only the database fill."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Fill patterns and corners

Fill patterns and corner shapes help distinguish elements and give a diagram its visual style. Compare the available styles below, then follow an example that changes only the database fill.

| Visual | Base fill | Corners | Additional effect |
| --- | --- | --- | --- |
| classic | solid | sharp | Standard role fill |
| soft | solid | round | Blends toward paper |
| outline | solid | sharp | Suppresses ordinary role fills |
| hatch | hachure | sharp | Parallel strokes |
| crosshatch | cross-hatch | round | Crossing strokes |
| zigzag | zigzag | round | Connected strokes |
| mixed | solid | round | Sharp storage and external shapes with hachure and cross-hatch respectively |
| bold | solid | round | Blends toward stroke color |

## Before and after

**Before** — find the green cylinder above the payment provider.

![Solid storage](/diagrams/orders-orders.png)

**After** — only the storage role receives crossed strokes.

![Cross-hatched storage](/diagrams/orders-storage.png)

```sh
npm run render:diagram -- docs/orders.puml --output storage.png --role-fill storage=cross-hatch
```

## Why corners sometimes stay the same

Roundness applies to eligible rectangles. Cylinders, actors, clouds and existing curved geometry retain their own paths. Frames and class dividers have separate paint rules. A role-specific fill can bring one category back into an outline drawing.

> **Important** Use `crosshatch` for the visual and `cross-hatch` for a fill. A new visual clears earlier per-role shape settings in the editor. In one CLI invocation explicit role flags apply last.

[Compare all eight styles](styling.md) or [inspect the configuration](configuration.md).
