# SketchUML

For diagram requests, follow [.claude/skills/sketchuml/SKILL.md](.claude/skills/sketchuml/SKILL.md).
Use `npm run render:diagram -- source.puml --output diagram.png` from the root.
No localhost or frontend build is required. `npm run render` rewrites examples.

- `scripts/render-diagram.mjs` handles arguments and files. `src/diagram.mjs`
  shares layout and export with `web/server/engine.mjs`. Keep HTTP and cache logic in `web/`.
- `src/plantuml/` validates and lays out source. `src/geometry/` interprets SVG.
  `src/styles.ts` defines presets. `src/excalidraw/` handles browser export.
- Use `examples/` for reviewed diagrams and `tests/corpus/` for syntax examples.
- Run `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm test`
  for code changes. Check the platform in `tests/visual/baseline/manifest.json`
  before comparing pixels. Never replace snapshots just to resolve platform drift.
