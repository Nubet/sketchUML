---
title: "CLI reference"
description: "CLI reference for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# CLI reference

Run from the root with npm run render:diagram --, or invoke node scripts/render-diagram.mjs directly. Flags are case-sensitive; unknown arguments fail. Each option below is accepted by the current parser. Boolean flags take no value.

## Complete option reference

```text
Usage: node scripts/render-diagram.mjs input.puml --output file.png [options]
  --output PATH    Write a .png, .svg or .excalidraw file
  --source TEXT    Render inline PlantUML instead of a file (use - for stdin)
  --preset ID      Drawing style (default: artist-light)
  --visual NAME    classic, soft, outline, hatch, crosshatch, zigzag, mixed, bold
  --scheme NAME    classic, pastel, ocean, forest, sunset, earth, monochrome
  --classic        Use the original monochrome layout
  --uniform        Disable role colors
  --flat-text      Disable typographic hierarchy
  --palette FILE   JSON role colors as [fill, stroke] pairs
  --spacing MODE   compact, normal or wide
  --routing MODE   auto or polyline
  --padding PX     Outer margin from 0 to 128
  --scale 1|2|3    PNG scale (default: 2)
  --paper-ink      Dark role fills with readable ink on transparent white-page exports
  --transparent    Omit the canvas background
  --json           Print a single JSON result or error to stdout
  --list-presets   Print available preset IDs
  --config FILE    Load {preset, style, scale, transparent} JSON
  --print-config   Resolve settings without rendering (no source/output needed)
  --save-config FILE  Save resolved settings after a successful render
  --list-options   Discover all supported values (use --json for agents)
  --theme NAME     light or dark
  --drawing NAME   Architect, Artist or Cartoonist
  --font NAME      Excalifont, Nunito, "Lilita One", "Comic Shanns"
  --font-size N    Supported size from --list-options
  --fill NAME      solid, hachure, cross-hatch or zigzag
  --stroke-width N  Supported width from --list-options
  --stroke-style NAME  solid, dashed or dotted
  --edges NAME     sharp or round
  --stroke-color COLOR / --background-color COLOR / --canvas-color COLOR
                   Excalidraw palette colors from --list-options
  --opacity N      Integer 0..100
  --color-mode MODE  roles or uniform
  --hierarchy MODE  on or off
  --background MODE  opaque or transparent (also overrides config)
  --role-fill ROLE=FILL / --role-edges ROLE=EDGES  Repeat per role
  --help           Show this help

Precedence: preset defaults < config style < visual < explicit style flags.
Scheme uses the final theme; role overrides apply last. Paths use current directory.
Example: --preset artist-light --visual mixed --scheme ocean --font Nunito
         --role-fill storage=cross-hatch --role-edges service=round
Config style accepts every DiagramStyle field, including both role palettes.
```

## Exact supported values

The following catalog is captured from the same resolver used by the CLI. Use --list-options --json to discover values in automation.

```json
{
  "presets": [
    "architect-light",
    "artist-light",
    "cartoonist-light",
    "architect-dark",
    "artist-dark",
    "cartoonist-dark"
  ],
  "visual": [
    "classic",
    "soft",
    "outline",
    "hatch",
    "crosshatch",
    "zigzag",
    "mixed",
    "bold"
  ],
  "scheme": [
    "classic",
    "pastel",
    "ocean",
    "forest",
    "sunset",
    "earth",
    "monochrome"
  ],
  "theme": [
    "light",
    "dark"
  ],
  "drawing": [
    "Architect",
    "Artist",
    "Cartoonist"
  ],
  "font": [
    "Excalifont",
    "Nunito",
    "Lilita One",
    "Comic Shanns"
  ],
  "font-size": [
    16,
    20,
    28,
    36
  ],
  "fill": [
    "solid",
    "hachure",
    "cross-hatch",
    "zigzag"
  ],
  "stroke-width": [
    1,
    2,
    4,
    8
  ],
  "stroke-style": [
    "solid",
    "dashed",
    "dotted"
  ],
  "edges": [
    "sharp",
    "round"
  ],
  "colors": [
    "transparent",
    "#1e1e1e",
    "#ffffff",
    "#f8f9fa",
    "#e9ecef",
    "#ced4da",
    "#868e96",
    "#343a40",
    "#fff5f5",
    "#ffc9c9",
    "#ff8787",
    "#fa5252",
    "#e03131",
    "#fff0f6",
    "#fcc2d7",
    "#f783ac",
    "#e64980",
    "#c2255c",
    "#f8f0fc",
    "#eebefa",
    "#da77f2",
    "#be4bdb",
    "#9c36b5",
    "#f3f0ff",
    "#d0bfff",
    "#9775fa",
    "#7950f2",
    "#6741d9",
    "#e7f5ff",
    "#a5d8ff",
    "#4dabf7",
    "#228be6",
    "#1971c2",
    "#e3fafc",
    "#99e9f2",
    "#3bc9db",
    "#15aabf",
    "#0c8599",
    "#e6fcf5",
    "#96f2d7",
    "#38d9a9",
    "#12b886",
    "#099268",
    "#ebfbee",
    "#b2f2bb",
    "#69db7c",
    "#40c057",
    "#2f9e44",
    "#fff9db",
    "#ffec99",
    "#ffd43b",
    "#fab005",
    "#f08c00",
    "#fff4e6",
    "#ffd8a8",
    "#ffa94d",
    "#fd7e14",
    "#e8590c",
    "#f8f1ee",
    "#eaddd7",
    "#d2bab0",
    "#a18072",
    "#846358"
  ],
  "roles": [
    "client",
    "service",
    "storage",
    "external",
    "boundary",
    "error"
  ],
  "color-mode": [
    "roles",
    "uniform"
  ],
  "hierarchy": [
    "on",
    "off"
  ],
  "background": [
    "opaque",
    "transparent"
  ],
  "spacing": [
    "compact",
    "normal",
    "wide"
  ],
  "routing": [
    "auto",
    "polyline"
  ],
  "padding": {
    "min": 0,
    "max": 128
  },
  "opacity": {
    "min": 0,
    "max": 100
  },
  "scale": [
    1,
    2,
    3
  ]
}
```

Use one positional .puml path or - for stdin. --source accepts text instead and cannot be combined with a positional input. Rendering requires --output; help, discovery and print-config do not. File extension selects export format. --palette is a partial role map, not a full settings file; --config loads settings.

Human success goes to stdout and errors to stderr. --json emits one success/error object to stdout; process exit status remains authoritative. See [agent integration](agents.md) for response fields and [configuration](configuration.md) for precedence.
