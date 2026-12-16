---
title: "Troubleshooting"
description: "Troubleshooting for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Troubleshooting

| Symptom | Check / action |
| --- | --- |
| CLI fails at startup | Node version, npm ci, writable .cache/runtime |
| Invalid arguments | Run --help and --list-options; quote fonts containing spaces |
| Invalid config | JSON types, unknown fields, supported style values; config validates before overrides |
| Syntax error | Inspect reported line and previous statement; keep one start/end pair |
| External-resource rejection | Inline definitions; remove preprocessing, image and URL references |
| No palette difference | Ensure role mode, matching inferred roles and visible filled elements |
| Uniform colors ignore scheme | Schemes require semantic roles; use --color-mode roles |
| Unexpected saved style after preset change | Resolved config retains explicit style values; remove those fields or override flags |
| Paper-ink rejected | Requires dark theme, role colors and transparent export |
| Transparent PNG still has filled shapes | Transparency removes canvas only; shape fills are separate |
| Large export fails | Reduce --scale or split source |
| Old output remains after failure | Check exit status/JSON success; do not rely on file existence |
| Visual baseline mismatch | Verify recorded platform before changing snapshots |

When reporting a problem include Node/platform, exact invocation, minimal PlantUML, config, error JSON and expected versus actual output. Avoid including private application data.

## Isolate a failure in three runs

```sh
node scripts/render-diagram.mjs --print-config
node scripts/render-diagram.mjs docs/orders.puml --output .cache/control.svg --json
node scripts/render-diagram.mjs docs/orders.puml --output .cache/control.png --scale 1 --json
```

If resolution fails, inspect the CLI environment and options. If the control works, substitute your source without custom styling. Then restore the config, followed by one flag at a time. If SVG succeeds but PNG fails, inspect [raster bounds](export.md) before changing syntax.

## Preview looks unchanged

Check for an error and a pending render. Restore a missing closing marker first. With valid input, choose the [Orders example](styling.md), a solid visual and role colors. Compare Ocean and Sunset on Orders API. If only a particular diagram looks unchanged, inspect the [role rules](roles.md). A reused layout is expected.

## Missing fonts or worker errors

Reload the production build and check the renderer assets described in [static deployment](deployment-guide.md). When the editor fails but the CLI succeeds, compare the effective font and source. If both fail, collect the [error response](responses.md) with a reduced diagram.
