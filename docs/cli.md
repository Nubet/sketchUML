---
title: "CLI reference"
description: "Start with a file, an output path and the smallest set of style flags you need. Run sketchuml from any directory after installation."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# CLI reference

Start with a file, an output path and the smallest set of style flags you need. Run sketchuml from any directory after installation.

```sh
sketchuml docs/orders.puml --output orders.svg --visual crosshatch --scheme classic --font "Comic Shanns"
```

Append the fragments below to a render command. Replace existing arguments instead of repeating them, except for role overrides. Boolean switches take no value. Discovery and print-config work without a diagram. Defaults assume Artist Light without a configuration file.

[Input and output](#input-and-output) · [Drawing and color](#drawing-and-color) · [Type and lines](#type-and-lines) · [Layout](#layout) · [Configuration and discovery](#configuration-and-discovery) · [Compatibility switches](#compatibility-switches)

## Input and output

### --output

Required for rendering. The extension selects .png, .svg or .excalidraw. Missing directories are created. Existing files require --force.

`--output orders.svg`

### --source

Inline source instead of a positional path. Supply real newlines as one argument. Use positional - for stdin. See the Node example below.

`--source "@startuml..."`

### --scale

Default 2. PNG only. Doubling scale quadruples the pixel area.

Allowed values: `1`, `2`, `3`.

`--scale 3`

### --transparent

Off by default. Omits the canvas while preserving shape backgrounds.

`--transparent`

### --background

Default opaque. Overrides both config transparency and the transparent switch.

Allowed values: `opaque`, `transparent`.

`--background opaque`

### --paper-ink

Off by default. Requires a dark theme, role colors and transparent output. For white pages use --preset artist-dark --transparent --paper-ink.

`--paper-ink`

## Drawing and color

### --preset

Default artist-light. Seeds drawing and theme before configuration fields are merged.

Allowed values: `architect-light`, `artist-light`, `cartoonist-light`, `architect-dark`, `artist-dark`, `cartoonist-dark`.

`--preset artist-light`

### --drawing

Default Artist. Overrides roughness without switching theme.

Allowed values: `Architect`, `Artist`, `Cartoonist`.

`--drawing Architect`

### --theme

Default light. Determines which role map the scheme and palette update.

Allowed values: `light`, `dark`.

`--theme dark`

### --visual

Unset by default. Sets base texture and corners and resets earlier role shape maps.

Allowed values: `classic`, `soft`, `outline`, `hatch`, `crosshatch`, `zigzag`, `mixed`, `bold`.

`--visual crosshatch`

### --scheme

Default role colors are Classic. Requires roles. Replaces the active theme's map before custom pairs merge.

Allowed values: `classic`, `pastel`, `ocean`, `forest`, `sunset`, `earth`, `monochrome`.

`--scheme classic`

### --color-mode

Default roles. Use uniform for a shared ink and surface across entities.

Allowed values: `roles`, `uniform`.

`--color-mode uniform`

### --palette

Optional JSON file. Supply any subset of client, service, storage, external, boundary and error as fill and stroke pairs.

`--palette docs/palette.json`

### --role-fill

Optional ROLE=FILL. Repeat for different roles. Last assignment to one role wins. Uses the values of --fill.

`--role-fill storage=cross-hatch`

### --role-edges

Optional ROLE=EDGES. Repeat for different roles. Only eligible shapes change. Uses the values of --edges.

`--role-edges service=round`

### --fill

Default solid. Overrides the visual base. Role overrides and mixed textures can still take priority.

Allowed values: `solid`, `hachure`, `cross-hatch`, `zigzag`.

`--fill hachure`

### --edges

Default sharp. Sets the base corner preference without changing arbitrary paths.

Allowed values: `sharp`, `round`.

`--edges round`

### --stroke-color

Default #1e1e1e. Global ink from the color catalog. Role strokes can override it. Quote hex values in shells.

`--stroke-color "#1971c2"`

### --background-color

Default #ffffff. Global shape fill in uniform mode. Accepts transparent or catalog hex colors.

`--background-color "#e7f5ff"`

### --canvas-color

Default #ffffff. Opaque page color from the catalog. Use --transparent to omit the canvas.

`--canvas-color "#f8f9fa"`

### --opacity

Default 100. Integer percentage from 0 to 100. Frame opacity can be reduced further.

`--opacity 80`

## Type and lines

### --font

Default Excalifont. Quote multiword family names.

Allowed values: `Excalifont`, `Nunito`, `Lilita One`, `Comic Shanns`.

`--font "Comic Shanns"`

### --font-size

Default 20. Base size before typographic hierarchy.

Allowed values: `16`, `20`, `28`, `36`.

`--font-size 16`

### --hierarchy

Default on. Adjusts relative size of titles, members and labels.

Allowed values: `on`, `off`.

`--hierarchy off`

### --stroke-width

Default 2. Detail strokes may be thinner.

Allowed values: `1`, `2`, `4`, `8`.

`--stroke-width 1`

### --stroke-style

Default solid. Check dashed UML relations after changing line appearance.

Allowed values: `solid`, `dashed`, `dotted`.

`--stroke-style dotted`

## Layout

### --spacing

Default normal. Changes internal layout distances. Use padding for the outer margin.

Allowed values: `compact`, `normal`, `wide`.

`--spacing wide`

### --routing

Default auto. Requests a different edge route where supported by the layout engine.

Allowed values: `auto`, `polyline`.

`--routing polyline`

### --padding

Default 18. Integer margin from 0 to 128 before PNG scaling.

`--padding 24`

## Configuration and discovery

### --config

Optional settings file. Relative paths start at the calling directory. Create it with --save-config.

`--config orders.json`

### --save-config

Off by default. Writes resolved settings after the diagram file. Keep the two paths distinct.

`--save-config orders.json`

### --print-config

Resolve without input or output. Plain stdout can be saved as JSON. With --json use the config property.

`--print-config`

### --list-options

Print supported values including the global color catalog. With --json read options.

`--list-options`

### --list-presets

Print the six IDs, one per line. With --json read presets.

`--list-presets`

### --json

Off by default. Emit a single result object on stdout, even for handled failures. Check exit status too.

`--json`

### --help

Print usage without rendering. Takes priority over discovery commands.

`--help`

## Compatibility switches

### --classic

Off by default. Skips presentation defaults. Unlike --visual classic it does not select a texture. Unlike --scheme classic it does not install role colors.

`--classic`

### --uniform

Off by default. Forces semantic coloring off even if --color-mode roles is present.

`--uniform`

### --flat-text

Off by default. Forces hierarchy off even when --hierarchy on is present.

`--flat-text`

## Inline source in Node

```js
import { execFileSync } from "node:child_process"
const source = "@startuml\nA -> B: Hello\n@enduml"
execFileSync(process.execPath, ["scripts/render-diagram.mjs", "--source", source, "--output", "hello.svg"])
```

## Inspect the color catalog

```sh
node scripts/render-diagram.mjs --list-options --json
```

Read `options.colors`. Transparent is accepted only for shape background among the three color fields. Use [custom role pairs](palettes.md) for arbitrary six-digit hex colors. See [configuration](configuration.md) for precedence and [JSON results](responses.md) for failure handling.

## Individual text edits

### --list-elements

List text labels and their IDs without writing an output. Add --json for automation.

### --overrides

Load a versioned JSON file with per-label color and fontSize overrides. Sizes range from 8 to 96. Colors use six-digit hex values.

See [text editing](text-editing.md) for a complete example.

### --check

Validate source, layout and scene without exporting. Export-specific limits are checked during export. Cannot be combined with `--output`, `--save-config`, `--force` or `--list-elements`.

### --strict

Fail before export if the diagram has warnings. JSON failures include the warnings and `WARNINGS_AS_ERRORS`.

### --force

Allow replacement of existing output and saved configuration files. Short form is `-f`. Without this option, existing destinations cause `OUTPUT_EXISTS`. Source and output paths must differ. Each replacement uses a temporary file and rename. Separate diagram and configuration writes are not a transaction.

### --version

Print the installed version. Short form is `-v`. Use `--json` for structured output.

### --format

Output format: `png`, `svg` or `excalidraw`. Overrides the extension and is required when using `--output -`.

### --max-width

Cap exported PNG width in pixels (integer from 1 to 12000). Preserves aspect ratio by reducing scale when needed.

### --max-height

Cap exported PNG height in pixels (integer from 1 to 12000). Preserves aspect ratio by reducing scale when needed.
