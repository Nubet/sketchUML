---
title: "Contributing"
description: "Reduce a bug to a single input before changing the renderer. Keep the shared pipeline independent of platform-specific APIs."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Contributing

Reduce a bug to a single input before changing the renderer. Keep the shared pipeline independent of platform-specific APIs.

## Find the right test

| Change | Implementation | First test |
| --- | --- | --- |
| New CLI value | scripts/diagram-options.mjs | tests/diagram-options.test.mjs |
| Palette or role detection | src/semantic.ts and src/visual.ts | tests/semantic.test.mjs and tests/palettes.test.mjs |
| Line routing or labels | src/geometry | tests/geometry.test.mjs and tests/curves.test.mjs |
| Reuse or abort behavior | src/pipeline.mjs | tests/pipeline.test.mjs |
| Format or dimensions | src/excalidraw | tests/exports.test.mjs |
| Editor color transitions | web/components/StyleControls.tsx | tests/color-mode.test.mjs plus an editor check |

## Review a change

1. Install both dependency trees with [the setup commands](getting-started.md). Add a failing test or a minimal corpus source.
2. Run the narrow test, implement the change and rerun it. Compare CLI and editor results using the same source.
3. Run lint, format:check, typecheck and npm test. For runtime changes add npm run test:runtime. Browser checks use installed Chrome.
4. For visual comparisons inspect tests/visual/baseline/manifest.json first. Match platform, Node, Chrome and lockfile. Investigate geometry before replacing any image.
5. Update the relevant guide, date and source fixture. Use `node scripts/render-docs.mjs` for published illustrations. Review changed images before staging.

> **Warning** The root render script rewrites reviewed examples. Use render:diagram to produce one temporary file.

See [development commands](development.md) and [deployment](deployment-guide.md).
