---
title: "JSON results and errors"
description: "With --json, the CLI returns a structured response that scripts can use to detect success or diagnose a failure. The examples below show the response fields and explain how to handle each error code."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# JSON results and errors

With --json, the CLI returns a structured response that scripts can use to detect success or diagnose a failure. The examples below show the response fields and explain how to handle each error code.

## Image response

```sh
node scripts/render-diagram.mjs docs/orders.puml --output .cache/orders.png --json
```

```json
{"success":true,"source":"docs/orders.puml","output":".cache/orders.png","preset":"artist-light","width":1700,"height":614,"durationMs":1201,"warnings":[]}
```

This is a captured run. Duration varies and dimensions can change with fonts or scale. SVG dimensions use scale one. Inline text is identified as `<inline>` and stdin as `-`. JSON preserves the given output path. Human output prints the resolved path.

## Editable scene response

```json
{"success":true,"source":"docs/orders.puml","output":".cache/orders.excalidraw","preset":"artist-light","durationMs":1220,"warnings":[]}
```

Width and height are omitted. Discovery returns a different success object with one of help, options, presets or config.

## Failure response

```sh
node scripts/render-diagram.mjs --source "@startuml" --output .cache/orders.png --json
```

```json
{"success":false,"error":{"code":"INVALID_SOURCE","message":"Enter one diagram between @startuml and @enduml."}}
```

Handled failures exit with status 1. Without JSON, errors go to stderr. A launch failure or killed process can produce no JSON at all.

| Code | Stage | Recovery |
| --- | --- | --- |
| INVALID_ARGUMENTS | Parser, config or palette | Inspect flags, file types and option discovery |
| INPUT_ERROR | Read source file | Check existence, permissions and byte size |
| INVALID_SOURCE | Source guard | Check delimiters, directives and resources |
| PLANTUML_SYNTAX_ERROR | Layout parser | Inspect optional error.line and preceding statement |
| RENDER_ERROR | Layout, scene or export | Reduce the model or lower PNG scale for raster failures |
| OUTPUT_ERROR | Write diagram or saved settings | Check both destinations before publishing either file |

> **Warning** A failed command can leave a previous file intact. A failed config write can also leave a newly written diagram. Use a fresh staging directory for [automated publication](automation.md).
