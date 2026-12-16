---
title: "Agent instructions and CI"
description: "Keep the renderer location and the target repository explicit. An agent working in another checkout should use the absolute path to the installed script and keep input and output relative to the target."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Agent instructions and CI

Keep the renderer location and the target repository explicit. An agent working in another checkout should use the absolute path to the installed script and keep input and output relative to the target.

## Codex project instructions

Merge this section into the target project's AGENTS.md. Replace the placeholder path once. Keep existing project instructions.

```text
For architecture diagrams, read the entry point, implementation and tests.
Write one self-contained source under docs/diagrams.
Run node /path/to/sketchUML/scripts/render-diagram.mjs input.puml --output diagram.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns" --json
Check exit status and JSON success. Inspect the exported image.
Report source paths, assumptions and unresolved branches.
```

## Claude Code skill example

Use a project skill file such as `.claude/skills/diagram/SKILL.md`. In this repository the existing sketchuml skill already covers the local renderer.

```markdown
---
name: diagram
description: Trace a feature and maintain its PlantUML diagram.
---
Read the relevant handlers and call sites before drawing arrows.
Use the renderer command in AGENTS.md with an argument array.
Compare the edited source and diagram with the previous version.
Retain the editable source and report any behavior inferred from names.
```

## Continuous integration

For a checkout containing the SketchUML CLI, run these steps after checking out the repository and selecting Node 24.16 or newer. Publish the artifact only if the step succeeds.

```yaml
- name: Install renderer
  run: npm ci
- name: Render architecture
  run: >-
    node scripts/render-diagram.mjs web/public/architecture/browser.puml
    --output artifacts/browser.svg --preset artist-light
    --visual crosshatch --scheme classic --font "Comic Shanns" --json
```

Use a clean artifact directory per run. Cache npm downloads separately from outputs. Keep the .puml beside the image in review. For a programmatic failure path see [Node and Python clients](automation.md).
