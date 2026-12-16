---
title: "Configuration reference"
description: "A configuration file stores diagram settings so you can reuse the same appearance across CLI runs. This reference covers the JSON fields, how overrides are applied and how to save a resolved configuration."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Configuration reference

A configuration file stores diagram settings so you can reuse the same appearance across CLI runs. This reference covers the JSON fields, how overrides are applied and how to save a resolved configuration.

## File envelope

`--config` accepts a JSON object with only `preset`, `style`, `scale` and `transparent`. All fields are optional. Unknown keys and invalid style values fail validation. Scale is a number; transparency is a boolean.

```json
{
  "preset": "artist-light",
  "style": {
    "visual": "mixed",
    "roleFills": {
      "storage": "cross-hatch"
    },
    "roleEdges": {
      "service": "round"
    },
    "rolePalette": {
      "service": [
        "#e5dbff",
        "#6741d9"
      ]
    }
  },
  "scale": 2,
  "transparent": false
}
```

## Style fields

| JSON field | Type / allowed values |
| --- | --- |
| roughness | Numeric drawing value: Architect 0, Artist 1, Cartoonist 2 |
| theme | light, dark |
| fontFamily | Numeric font ID; obtain a resolved config with --font and --print-config |
| fontSize | 16, 20, 28, 36 |
| fillStyle | solid, hachure, cross-hatch, zigzag |
| strokeWidth | 1, 2, 4, 8 |
| strokeStyle | solid, dashed, dotted |
| edges | sharp, round |
| strokeColor, backgroundColor, canvasColor | Excalidraw palette values; only backgroundColor may be transparent |
| opacity | Integer 0..100 |
| visual | Visual name from --list-options |
| semantic, hierarchy, paperInk | Boolean |
| spacing | compact, normal, wide |
| routing | auto, polyline |
| padding | Integer 0..128 |
| roleFills | Partial role-to-fill map |
| roleEdges | Partial role-to-corners map |
| rolePalette, darkRolePalette | Partial role-to-[fill, stroke] maps; six-digit hex colors |

## Resolution order

CLI preset overrides config preset. The selected preset supplies base values, followed by presentation defaults unless `--classic` is set. A config visual supplies the associated fill and corners first. Explicit config fields override those defaults. Config style merges next and must already be valid. CLI visual applies next, resetting role texture/corner maps. Explicit style flags override it. Color mode and hierarchy follow; legacy `--uniform` and `--flat-text` force these off. Scheme uses the final theme, custom palette merges over that scheme, and repeated role overrides apply last (last value for a role wins).

Scale and transparency flags override config. `--background` overrides `--transparent`. Paper ink requires semantic dark styling and transparent export, including when enabled in config. Classic suppresses presentation defaults; it does not erase config fields.

## Save and replay

```sh
npm run render:diagram -- docs/orders.puml --output hello.png --visual mixed --scheme ocean --save-config style.json
npm run render:diagram -- docs/orders.puml --output hello.svg --config style.json
node scripts/render-diagram.mjs --config style.json --font Nunito --print-config
```

Save-config writes after successful rendering. Print-config resolves settings without source/output. Without --json its stdout is directly usable as a config file; with --json read the config property of the success envelope. Saved files contain resolved values, so changing only the preset does not remove existing style overrides.

## Verify a partial style

Save the following as `partial.json`.

```json
{"style":{"visual":"crosshatch","roleFills":{"storage":"solid"}}}
```

```sh
node scripts/render-diagram.mjs --config partial.json --print-config
node scripts/render-diagram.mjs --config partial.json --visual soft --print-config
```

The first result uses cross-hatch and round corners, with solid storage. The second uses Soft and clears the storage exception. To keep it, repeat `--role-fill storage=solid` on the second command. A partial visual in this version expands like the CLI visual. Older checkouts may leave the base fill solid.

## Decide what to commit

Use a partial file for a team policy that inherits future defaults. Save a fully resolved file for repeatable artwork. Keep source, config and output in separate paths. Test light and dark explicitly if the file carries both rolePalette and darkRolePalette.
