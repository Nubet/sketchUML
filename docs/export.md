---
title: "Export and transparency"
description: "SketchUML exports PNG images, SVG files and editable Excalidraw scenes. This guide helps you choose a format and explains transparency, resolution and export limits."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Export and transparency

SketchUML exports PNG images, SVG files and editable Excalidraw scenes. This guide helps you choose a format and explains transparency, resolution and export limits.

[![Export menu with scale and transparency choices](/editor/export.png)](/editor/export.png)

## PNG for a fixed-size destination

Choose 1×, 2× or 3×. Download PNG saves diagram.png. Copy PNG uses the browser clipboard and the same raster exporter. If clipboard access fails, download and attach the file. Check a transparent image against the final background.

## SVG for a scalable document

Download SVG creates a standalone vector file. Open it in a browser and zoom into a label. SVG uses scale one. Raising PNG scale has no effect on it. The exported SVG contains the hand-drawn scene, not PlantUML's intermediate layout.

## Excalidraw for collaboration

Download EXCALIDRAW and open diagram.excalidraw in Excalidraw. Move an object or adjust its label. Keep the .puml file separately for future regeneration. Manual edits to the scene cannot be merged back automatically. Scene JSON bypasses the image bounds checks and has no width or height fields in the CLI response.

## Calculate a safe size

Image exports allow up to 12,000 per axis, 16 million pixels and 12 million encoded bytes. Start from the padded dimensions. A 2400 × 1800 drawing at 2× becomes 4800 × 3600, or 17,280,000 pixels. Both axes fit but the area fails. At 1× it uses 4,320,000 pixels. A file can still exceed the encoded byte limit.

If SVG exceeds bounds, lower padding or split the diagram. For a transparent image with filled shapes, see [paper ink](themes.md). For exact output names use the [CLI](cli.md).
