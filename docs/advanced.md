---
title: "Advanced settings"
description: "Start with a drawing preset and adjust one property at a time. Return to this menu whenever a visual choice needs refinement."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Advanced settings

Start with a drawing preset and adjust one property at a time. Return to this menu whenever a visual choice needs refinement.

[![Diagram preset menu with visual styles and role palettes](/editor/preset.png)](/editor/preset.png)

## Switch from uniform back to roles

Open Diagram preset, select Switch to uniform colors and choose a swatch set. Reopen Diagram preset and switch to role colors. Choose Ocean, then Sunset. Compare the Orders API rectangle and Order store cylinder. The selected role colors should change even while layout stays fixed.

[![Colors tab and fill and stroke controls for each role](/editor/advanced.png)](/editor/advanced.png)

## What changes and what survives

| Action | Changes | Preserves |
| --- | --- | --- |
| Select another preset | Roughness and diagram theme | Font, shape choices and palette maps |
| Choose a visual | Base fill and corners, clears role shape overrides | Drawing, font and colors |
| Choose a scheme | Replaces the active theme's role map | Other theme and shape controls |
| Return to roles | Restores default global ink, background and canvas colors | Role maps and shape choices |
| Drawing → Fill style | Clears visual selection and role fills | Role corner overrides |
| Drawing → Edges | Sets corners for every role | Fill settings |
| Reset role shapes | Clears both role shape maps | Base treatment and colors |
| Reset all | Rebuilds style for the current preset | Source, export scale and transparency |

## Refine one element category

In Colors enable Color by UML role. In Drawing find Shape by role and choose storage, then cross-hatch. Compare [the expected result](textures.md). All matching storage objects change together.

In Text try hierarchy on and off. Group titles use 125% of base size, members 90% and arrow labels 85%, with a 14 px lower bound on labels. In Layout increase spacing to separate crowded nodes. Choosing a canvas color switches export back to an opaque background. Check [export settings](export.md) last.
