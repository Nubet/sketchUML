# SketchUML

For diagram requests, follow [.claude/skills/sketchuml/SKILL.md](.claude/skills/sketchuml/SKILL.md).
Use `npm run render:diagram -- source.puml --output diagram.png` from the root.
No localhost or frontend build is required. `npm run render` rewrites examples.

- `scripts/render-diagram.mjs` handles arguments and files. `src/pipeline.mjs`
  shares layout and scene reuse across `src/runtime/node.mjs` and `src/runtime/browser.mjs`.
  Web is statically exported; do not introduce a rendering API or server.
- `src/plantuml/` validates and lays out source. `src/geometry/` interprets SVG.
  `src/styles.ts` defines presets. `src/excalidraw/` handles shared scene generation and export.
  Legacy JVM/Chrome renderers exist only in `tests/helpers/` for frozen baseline checks.
- Use `examples/` for reviewed diagrams and `tests/corpus/` for syntax examples.
- Run `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm test`
  for code changes. Check the platform in `tests/visual/baseline/manifest.json`
  before comparing pixels. Never replace snapshots just to resolve platform drift.
