---
title: "Runtime and rendering pipeline"
description: "The browser editor and CLI share a rendering pipeline but use different runtime adapters. This page follows their inputs, layout, scene creation and exports so you can locate where their behavior differs."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Runtime and rendering pipeline

The browser editor and CLI share a rendering pipeline but use different runtime adapters. This page follows their inputs, layout, scene creation and exports so you can locate where their behavior differs.

[![Browser request sequence](/diagrams/architecture-browser.png)](/diagrams/architecture-browser.png)

## Locate the first divergent artifact

| Boundary | Browser | Node |
| --- | --- | --- |
| Source and settings | Workspace state and useRender | parseCommand and resolveOptions |
| Layout | Module worker responds with an ID | In-process layout adapter |
| Geometry | DOMParser and a canvas context | linkedom and native Canvas |
| Preview | Export SVG before presenting a result | No required preview pass |
| Delivery | Blob captured by the result closure | Encoded bytes or text written to disk |

Start with identical UTF-8 input and a clean preset. Compare the effective style including hierarchy and spacing. If the geometry is already different at layout, inspect the injected skin parameters. If layout agrees but line widths or labels differ, inspect the scene before encoding.

## Trace a browser request

In `src/runtime/browser.mjs`, layout lazily creates the worker. A monotonically increasing ID associates a reply with its promise. A reply carrying an error rejects that request with its optional line. A worker-level error rejects pending requests, clears the map and terminates the worker. The next layout can construct a fresh worker.

Font loading happens before scene creation. Missing family errors point to asset loading or registration. Browser SVG download wraps the prepared SVG. PNG and editable output use the captured scene. An SVG preview can therefore succeed while a high-scale PNG fails.

## Trace a CLI request

[![Node invocation](/diagrams/architecture-node.png)](/diagrams/architecture-node.png)

Discovery can return before source loading. A real render prepares the scene, exports one format and writes it before saving any requested config. An output failure can happen after the diagram is present. See [process responses](responses.md) and [cache ownership](caching.md).
