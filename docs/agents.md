---
title: "Agent integration"
description: "Coding agents can use the CLI to generate diagrams directly from a repository. This guide explains how to prepare source files, render them and verify the result before reporting success."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Agent integration

Coding agents can use the CLI to generate diagrams directly from a repository. This guide explains how to prepare source files, render them and verify the result before reporting success.

## Reliable automation contract

Use the production Node CLI directly. Do not start a frontend, rendering API or browser for ordinary diagram exports. Discover capabilities with `--list-options --json` and presets with `--list-presets --json`. Invoke subprocesses with an argument array rather than building shell commands from source text.

1. Inspect relevant source declarations and call sites before modeling behavior.
2. Save one self-contained PlantUML diagram (up to 32 KiB) in `docs/diagrams/<topic>.puml` in the target project unless directed otherwise.
3. Render with `--json` and an explicit output path.
4. Check exit status and parse the single stdout JSON object.
5. Correct syntax using error.line and the preceding statement; inspect the exported image for clipping and arrow direction.
6. Report source/output paths and assumptions. Preserve the editable source alongside the export.

```sh
node /absolute/path/to/sketchuml/scripts/render-diagram.mjs docs/diagrams/orders.puml --output docs/diagrams/orders.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns" --json
```

A successful JSON response includes `success: true`, `source`, `output`, `preset`, `durationMs` and `warnings`. Only PNG and SVG responses include dimensions. Plain text output shows the absolute output path. JSON preserves the path you supplied and identifies inline source as `<inline>`.

Failure exits nonzero and returns success=false with error.code, error.message and optional error.line. Codes include INVALID_ARGUMENTS, INPUT_ERROR, INVALID_SOURCE, PLANTUML_SYNTAX_ERROR, RENDER_ERROR and OUTPUT_ERROR. A previous output can remain after a failed invocation; file existence alone is not proof of success.

Use a saved config for repeatable project branding. Do not invent font IDs or unsupported hex global colors: discover options and resolve a config first. Do not retry syntax errors unchanged. Split oversized diagrams or reduce raster scale for resource failures. Never regenerate all reviewed examples merely to render one file.

Project-specific diagram guidance is maintained in .claude/skills/sketchuml/SKILL.md. The renderer does not verify that a diagram faithfully represents application behavior; that remains the agent's responsibility.

## Implement a workflow

- [Trace code to UML](code-to-diagram.md) using the actual cache decisions.
- [Configure project instructions and CI](agent-setup.md) for repeatable exports.
- [Run Node and Python clients](automation.md) including a deliberate stale-output failure.
- [Interpret JSON results](responses.md) and separate input failures from export failures.
