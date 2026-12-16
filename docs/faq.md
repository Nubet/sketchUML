---
title: "Frequently asked questions"
description: "Find answers to common questions about installation, saved drafts, editable exports and differences between renders."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Frequently asked questions

Find answers to common questions about installation, saved drafts, editable exports and differences between renders.

## Do I need Java or a PlantUML server?

The production CLI uses the bundled local engine after installation. No Java, running browser or rendering service is required. Legacy visual checks are a separate development workflow.

## Can I paste Mermaid or import an Excalidraw scene?

The editor accepts PlantUML. The editable Excalidraw scene is an output. Keep the .puml source for regeneration. Editing a scene does not update the model.

## Where is my source stored?

The regular workspace stores the latest draft in browser storage. A docs example opens with isolated source and settings. The CLI reads a file, stdin or inline text and writes to the requested path. See [files and preview](editing.md).

## Why does a green state mean success?

The state classifier reuses the storage palette for labels such as Ready. Here, `storage` simply names a color in the palette. It does not imply that the state depends on a database. See [semantic coloring](roles.md).

## Can I share a style between the editor and CLI?

Both use the same style model. There is no browser import for a CLI settings file. Recreate the controls with flags and use [save-config](cli.md#save-config) for subsequent automated exports.

## Why does the preview fit while the download fails?

Preview zoom is independent of export resolution. Check padded bounds and raster scale in [export limits](export.md). If a syntax error is visible the preview may be from an earlier edit.

## Are two renders guaranteed to match pixel for pixel?

Fonts, platform and runtime versions affect measurements. Store the source and resolved settings, pin dependencies and compare against a matching [baseline environment](contributing.md).
