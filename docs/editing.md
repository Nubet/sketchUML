---
title: "Files and live preview"
description: "The editor lets you open a PlantUML file and see changes as you type. This guide explains how drafts are saved and how to recover when an edit fails to render."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Files and live preview

The editor lets you open a PlantUML file and see changes as you type. This guide explains how drafts are saved and how to recover when an edit fails to render.

## Protect your draft

The normal workspace restores the latest source and settings from this browser profile on the same origin. Opening a file or choosing a built-in example replaces the current source. Copy any draft you need to a local .puml file first. Opening a file reads its contents once. Edits do not write back to disk.

| Browser key | Stored value |
| --- | --- |
| source | Current PlantUML including incomplete edits |
| diagramSettings | Preset ID, style, scale and transparency |
| theme | Workspace light or dark preference |

> **Warning** Clearing site storage removes local drafts. A different browser or origin has separate storage. If you see Unable to save locally, copy the text before closing the tab.

Links from the diagram guides open an isolated example. Its source and diagram settings are excluded from autosave. Reloading that link starts over from the original example.

## Recover from a broken edit

1. Start with a rendered diagram. Delete `@enduml` and pause for half a second.
2. The last successful image can stay visible. Check the error in Code. Download and copy require the current input to have rendered successfully.
3. Restore the closing line. Click Render to bypass the normal 450 ms delay.
4. Change one visible label and confirm the preview follows it before exporting.

A new edit cancels the previous request. Rapid typing may skip intermediate previews. If the error includes a line, check the preceding statement too. For blocked directives see [input restrictions](capabilities.md).
