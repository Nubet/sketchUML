---
title: "Recipes"
description: "Recipes for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Recipes

## Technical monochrome

```sh
npm run render:diagram -- hello.puml --output technical.svg --preset architect-light --color-mode uniform --fill solid --edges sharp
```

## Friendly role colors

```sh
npm run render:diagram -- hello.puml --output friendly.png --visual soft --scheme pastel --font Nunito
```

## Transparent dark-role ink for white documents

```sh
npm run render:diagram -- hello.puml --output paper.png --preset artist-dark --transparent --paper-ink
```

## Custom role palette

Save palette.json:

```json
{"service":["#e5dbff","#6741d9"],"storage":["#d3f9d8","#2b8a3e"]}
```

```sh
npm run render:diagram -- hello.puml --output branded.png --scheme ocean --palette palette.json --spacing wide --padding 24
```

## Standard input (POSIX shell)

```sh
cat hello.puml | node scripts/render-diagram.mjs - --output stdin.svg --json
```

## Standard input (PowerShell)

```powershell
Get-Content -Raw hello.puml | node scripts/render-diagram.mjs - --output stdin.svg --json
```

Use a file for complex Unicode sources when shell encoding is uncertain. Commands use hello.puml from Getting started. Role-specific results require matching inferred roles in the source.
