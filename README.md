# SketchUML

Render PlantUML as a hand-drawn PNG or standalone SVG through one shared engine.
CLI runs locally in Node.js; Web renders entirely in the user's browser.
Neither requires Java, native Graphviz, Chrome, a rendering server or an API.

## First render

Install Node.js 24.16 or newer. From the root of this checkout:

```sh
npm ci
npm run render:diagram -- examples/sequence/source.puml --output .cache/sequence.png
```

The official TeaVM PlantUML engine, Viz.js WASM, native Canvas and fonts are
installed by npm. Rendering works offline after installation, including the
first render. No local HTTP server or `web/` installation is needed for CLI.
The Node adapter bundles Excalidraw into `.cache/runtime/` at startup because
the installed package includes browser CSS imports; this directory must be writable.

Inline input and standard input are also supported:

```sh
node scripts/render-diagram.mjs --source '@startuml
Alice -> Bob: Hello
@enduml' --output diagram.svg
cat diagram.puml | node scripts/render-diagram.mjs - --output diagram.png
```

The local `sketchuml` executable is declared through `package.json.bin` for
linked installations. This repository has not been published as an npm package.

## Web and Vercel

```sh
npm ci
npm ci --prefix web
npm run dev:web
```

For deployment, run `npm run build:web`. The output is **`web/out/`**, a static
site with locally hosted Monaco, renderer code, WASM and font resources.
`vercel.json` configures installation, build and output from the repository root;
import the repository into Vercel with the root directory set to `.`.
No functions, environment secrets or backend are required. No deployment is
performed by the build command.

Layout runs in a Web Worker. The current layout and scene are reused when
possible; changing export scale or transparency reuses the scene. The preview
uses SVG; PNG is created only on download or copy. Source is never sent to a
remote renderer. Aborted edits cannot replace the latest preview.

## Render from any project

Set `SKETCHUML_HOME` to the absolute path of this checkout. From your project:

```sh
node "$SKETCHUML_HOME/scripts/render-diagram.mjs" --list-presets
node "$SKETCHUML_HOME/scripts/render-diagram.mjs" docs/orders.puml \
  --output docs/orders.svg --preset architect-dark --transparent
```

Paths are relative to the calling directory. The CLI creates missing output
directories, replaces the specified output and prints its absolute path on
success. On failure it writes to stderr and exits nonzero. Use `--help` for flags.

- `--preset`: `architect-light`, `artist-light` (default), `cartoonist-light`,
  `architect-dark`, `artist-dark`, `cartoonist-dark`.
- `--scale`: PNG scale 1, 2 (default) or 3. `--transparent` omits the canvas background.
- Use one UTF-8 `@startuml` / `@enduml` diagram per `.puml` file, up to 32 KiB.
  Inline definitions; preprocessing and external resources are disabled.
- For syntax errors, check the reported line and the preceding statement.
  For oversized exports, reduce scale or split the diagram. For launch errors,
  check the Node version, npm dependencies and write access to `.cache/runtime/`.

`npm run render` regenerates reviewed repository examples through the historical
JVM/Chrome development helper, which still needs those tools. Use
`npm run render:diagram` for the production CLI.

## Verification

`npm run test:all` runs lint, formatting, types, unit/regression tests, the
80-diagram Node corpus, the static browser application and SVG/PNG visual
checks. Browser regression tests require Chrome as a development tool; the
historical semantic regression tests also use Java. Neither is required by
the production CLI or static deployment. `npm run test:corpus` exercises the
new Node renderer, including offline export, without Java.

`npm run benchmark` summarizes measurements captured by the runtime tests in
`tests/runtime/report.json`. See [ARCHITECTURE.md](ARCHITECTURE.md) for runtime
choices, compatibility results, baseline provenance and limitations.

## Semantic styling

The CLI and editor enable role colors and text hierarchy by default. Choose a
drawing preset independently. In Advanced Settings, edit the fill and outline
for each role, or choose a uniform palette to turn off role colors.

```sh
npm run render:diagram -- tests/hashtune/components.puml --output .cache/components.png
npm run render:diagram -- tests/hashtune/job-states.puml --output .cache/states.svg --spacing wide --padding 24
```

| Role | Fill | Outline | Other uses |
| --- | --- | --- | --- |
| client | #d0ebff | #1971c2 | Interfaces, actors and infrastructure nodes |
| service | #e5dbff | #6741d9 | Processing states and application logic |
| storage | #d3f9d8 | #2b8a3e | Entities, completed states and catalog operations |
| external | #fff3bf | #e67700 | Abstract classes, waiting states and administration |
| boundary | #f1f3f5 | #868e96 | System frames and sequence fragments |
| error | #ffe3e3 | #c92a2a | Failure states and rejected messages |

Roles are inferred from the diagram type, declaration and English label.
Unrecognized components default to service. Use `--palette colors.json` with
a partial mapping such as `{"client":["#dbeafe","#1d4ed8"]}` to replace color
pairs. Values are six-digit hex colors in fill, outline order. Use a dark preset such as
`--preset artist-dark` for the dark diagram theme. Dark role defaults use
Excalidraw's Open Color shades and dark mode filter. Custom pairs are final
display colors for the selected theme. In Advanced Settings ? Colors, choose
Diagram theme to edit each palette independently. The app theme is separate.

- For white pages, use `--preset artist-dark --transparent --paper-ink` to keep dark role fills with dark external labels and arrows.
- `--uniform` disables role colors. `--classic` restores the original preset and layout.
- `--flat-text` restores the original font sizing. Hierarchy uses 125% for group
  headings, 100% for names, 90% for members and 85% for arrow labels with a 14 px floor.
- `--spacing compact|normal|wide` adjusts PlantUML layout hints. `--padding 0` through
  `--padding 128` sets the outer margin before PNG scaling.
- `--routing auto` preserves PlantUML endpoints and simplifies gentle bends in
  clear corridors. `--routing polyline` requests segmented graph edges. Sequence
  diagrams retain their message order and lifelines. Dense graphs can still have crossings.

The nine original HashTune inputs are in `tests/hashtune/`. Use the same command
with `--classic` and a second output path for a side-by-side review.

## JSON output

```sh
node scripts/render-diagram.mjs examples/class/source.puml --output .cache/class.png --json
```

Parse stdout as one JSON object. With npm, use `npm run --silent render:diagram --`
before the arguments to suppress npm's script banner.

- Exit 0: `success: true`, `source` and `output` as supplied, `preset`, `width`,
  `height`, `durationMs` and `warnings` (currently empty). PNG dimensions are
  pixels after scaling; SVG dimensions are unscaled and may be fractional.
  `--list-presets` and `--help` return `presets` and `help` respectively instead.
- Exit 1: `success: false` and an `error` with `code`, `message` and, when
  available, a one-based `line`. Branch on `INVALID_ARGUMENTS`, `INPUT_ERROR`,
  `INVALID_SOURCE`, `PLANTUML_SYNTAX_ERROR`, `RENDER_ERROR` or `OUTPUT_ERROR`.

## Claude Code

In this checkout, try `/sketchuml Draw the CLI render sequence in architect-dark`.
To use it across projects, copy `.claude/skills/sketchuml/` including its references
to `~/.claude/skills/sketchuml/` and export `SKETCHUML_HOME` with this checkout's
absolute path before launching Claude Code. Other agents can follow [AGENTS.md](AGENTS.md).

## Code quality

Run `npm run lint` (Oxlint) and `npm run format:check` (Prettier) before committing.
Use `npm run lint:fix` for automatic lint fixes and `npm run format` to format
JavaScript and TypeScript across the renderer, tools, tests and web app.

Export an editable Excalidraw scene:

```sh
npm run render:diagram -- examples/sequence/source.puml --output .cache/sequence.excalidraw
```

Open the downloaded `.excalidraw` file in Excalidraw to edit individual elements.
