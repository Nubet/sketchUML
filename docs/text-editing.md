---
title: "Edit individual text labels"
description: "Customize individual labels in the browser and reuse the edits from the CLI."
created: 2026-12-18
updated: 2026-12-18
status: published
---

# Edit individual text labels

You can change a label's color and size after generating a diagram. These edits apply on top of the selected preset and remain in effect when global styling changes.

## In the editor

Choose **Edit text** and click a label in the preview, or pick one from the numbered list. A dot marks labels you've edited.

Choose a swatch, open the color picker or enter a hex color. Adjust the size with **+** and **minus** or type a value from 8 to 96 px. Press Enter or leave the field to apply a typed value.

Use **Undo edit** to reverse the last change or **Reset this label** to restore the selected label. Open **Manage edits** to save, load or reset all edits. Press Escape or choose **Done editing** to leave the editor.

Save edits downloads a JSON file that can be loaded in the editor or passed to the CLI. Keep the PlantUML source with that file. Normal workspace autosave includes text edits.

## From the command line

```sh
node scripts/render-diagram.mjs docs/orders.puml --list-elements --json
```

Copy the exact ID returned for the desired label into an edits file.

```json
{"version":1,"elements":{"entity:Orders:Orders%20API:0":{"color":"#e03131","fontSize":28}}}
```

```sh
node scripts/render-diagram.mjs docs/orders.puml --overrides text-edits.json --output edited.png --json
node scripts/render-diagram.mjs docs/orders.puml --overrides text-edits.json --output edited.svg
node scripts/render-diagram.mjs docs/orders.puml --overrides text-edits.json --output edited.excalidraw
```

## Placement and identity

Text is measured again before placement. Enlarging a label can still make it too large for its container. Check nearby borders and arrows before exporting. This feature changes appearance only. Edit the PlantUML source to change the words.

IDs include the owning entity or relation, the label text and an occurrence number. Renaming a label or changing repeated identical labels can change its ID. Unmatched edits produce warnings in the CLI response. Rediscover labels after structural changes. Actor and participant labels can appear more than once, so inspect the occurrence suffix when choosing an ID.

