---
title: "Troubleshooting"
description: "Use this page to diagnose installation, rendering, styling and export problems. Start with the symptom table, then follow the checks below to narrow down the cause."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Troubleshooting

Use this page to diagnose installation, rendering, styling and export problems. Start with the symptom table, then follow the checks below to narrow down the cause.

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
