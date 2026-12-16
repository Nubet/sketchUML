---
title: "Recipes"
description: "These examples show how to document common software designs, including service boundaries, API calls and data relationships. Each recipe includes editable PlantUML, a rendered diagram and a suggested change to try."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Recipes

These examples show how to document common software designs, including service boundaries, API calls and data relationships. Each recipe includes editable PlantUML, a rendered diagram and a suggested change to try.

- [Map a service boundary](service-map.md) — Document which public entry point reaches which internal component.
- [Trace an API call](payment-api.md) — Review the order of calls behind a payment authorization.
- [Document authentication](login-flow.md) — Separate the user-facing result from the internal verification call.
- [Model invoice ownership](data-model.md) — Review a one-to-many relationship before translating it to a schema.

## Technical monochrome

```sh
npm run render:diagram -- docs/orders.puml --output technical.png --preset architect-light --uniform --fill solid --edges sharp
```

![Architect Light without role colors](/diagrams/orders-technical.png)

Inspect the lines and arrows without color. Use SVG instead of PNG if you need to enlarge this for a design review.

## Friendly role colors

```sh
npm run render:diagram -- docs/orders.puml --output friendly.png --visual soft --scheme pastel --font Nunito
```

![Soft pastel diagram with Nunito](/diagrams/orders-friendly.png)

Compare the provider and storage shapes. If the colors are too close in print, try mixed fills. For repeatable team styling see [project branding](branding.md).

## Transparent dark shapes for white pages

```sh
npm run render:diagram -- docs/orders.puml --output paper.png --preset artist-dark --transparent --paper-ink
```

![Dark fills and paper ink](/diagrams/orders-paper.png)

Place the transparent PNG on the intended page and check the thin connectors. See [theme choices](themes.md) for the required combination.

## Read stdin

On a POSIX shell use the file as stdin.

```sh
node scripts/render-diagram.mjs - --output stdin.svg --json < docs/orders.puml
```

In PowerShell send one string.

```powershell
Get-Content -Raw docs/orders.puml | node scripts/render-diagram.mjs - --output stdin.svg --json
```

Use a file path for complex Unicode sources when shell encoding is uncertain.
