---
title: "Syntax and limits"
description: "SketchUML supports the diagram examples shown in the guides, with restrictions on input, layout complexity and export size. This page explains those limits and how to check a PlantUML construct that is not covered by an example."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Syntax and limits

SketchUML supports the diagram examples shown in the guides, with restrictions on input, layout complexity and export size. This page explains those limits and how to check a PlantUML construct that is not covered by an example.

## Source guard

Supply one UTF-8 diagram up to 32,768 bytes. Multibyte characters can reach the limit earlier than the character count suggests. The guard checks the raw source before layout. Extra start or end markers can be counted even inside labels.

| Rejected input | Alternative |
| --- | --- |
| Includes, preprocessing directives or function calls using percent syntax | Expand the definitions into one inline model |
| HTTP, HTTPS, FTP and file references | Use a short service name and place the URL in surrounding documentation |
| Embedded images | Use a named component or artifact |
| Path and dotExecutable skin parameters | Use local built-in layout |
| Multiple diagrams | Render each file separately |

## Layout guard

Generated layout SVG is capped at 1,000,000 characters and 1,500 counted text, rectangle, path, polygon, line and ellipse nodes. One UML entity can produce many SVG nodes. Split by responsibility or interaction when a compact source creates a complex layout.

## Export guard

The [image limits](export.md) apply after conversion. Lowering PNG scale cannot fix a source rejection, a layout guard or unsupported SVG geometry. An editable scene skips image bounds checks but still requires successful layout and conversion.

## Verify a new construct

Start with the closest sample in tests/corpus. Add one statement. Render SVG and Excalidraw. Compare labels, direction and boundaries. If the feature fails, keep the smallest reproducer with the diagnostic and [report the stage](troubleshooting.md).
