---
title: "Development and deployment"
description: "This page lists the commands used to develop SketchUML and explains how the documentation is built and maintained. For a step-by-step contribution checklist, see Contributing."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Development and deployment

This page lists the commands used to develop SketchUML and explains how the documentation is built and maintained. For a step-by-step contribution checklist, see Contributing.

## Commands

| Command | Purpose |
| --- | --- |
| npm ci | Install root dependencies from lockfile |
| npm ci --prefix web | Install editor dependencies |
| npm run dev:web | Local Next.js editor |
| npm run build:web | Static build into web/out |
| npm run lint | Lint source, scripts, tests and web code |
| npm run lint:fix | Apply lint fixes |
| npm run format | Rewrite code formatting |
| npm run format:check | Check formatting |
| npm run typecheck | TypeScript verification |
| npm test | Unit and regression tests |
| npm run test:corpus | Node syntax/runtime corpus |
| npm run test:browser | Build and test browser runtime |
| npm run test:runtime | Node corpus plus browser runtime |
| npm run test:visual | Strict visual comparison |
| npm run test:all | Combined quality and runtime/visual checks |
| npm run compare | Visual comparison report |
| npm run benchmark | Summarize recorded runtime measurements |
| npm run render | Rewrite reviewed examples; not the single-file CLI |
| npm run probe | Legacy Java geometry probe |

For code changes run lint, format:check, typecheck and npm test. Browser development tests require Chrome; legacy baseline helpers may require Java. Check tests/visual/baseline/manifest.json before comparing pixels. Never replace snapshots merely to hide platform drift.

## Static deployment

Run `npm run build:web` from the repository root. Vercel uses that directory as the project root and publishes `web/out`. The build runs locally without deploying anything. No server functions or secrets are required. Keep runtime WASM, fonts and editor assets local.

## Documentation publishing contract

Public pages live directly under docs as Markdown with YAML front matter: title, description, created, updated, status. navigation.json explicitly lists publishable pages and order. Render only those entries at build time; existing excaliplant analysis and gallery directories are working material and intentionally excluded.

The Next.js /docs route reads this manifest at build time, parses front matter and compiles Markdown to HTML as statically generated routes. Resolve relative .md links to docs routes and preserve fenced code blocks/tables. No runtime filesystem API or rendering server is needed. The /docs route uses react-markdown and remark-gfm, including tables and fenced code blocks. Raw embedded HTML is not executed.

Dates are ISO calendar dates. Update updated when changing a page; retain created. Content is English for a consistent public reference and agent consumption. Review CLI help/options against the reference whenever arguments change.

## Verify published content

Run `node --test tests/docs.test.mjs` to check local links, headings, syntax guards, JSON samples, CLI flags, assets and executable Node examples. This is included in `npm test`. The flag checks compare the help listing and option discovery with the reference.

Run `npm run test:docs` with Chrome installed to rebuild the static site and exercise the exported pages. The test serves files through Playwright request interception. It checks the clipboard, isolated example tab, search, CLI anchor and mobile navigation without a development server.

To add a guide, register its group, title, slug and file in navigation.json. Keep the Markdown heading identical to the title. Place a PlantUML fence immediately before its PNG to enable Code and Preview. Register fixture paths in diagram-sources.json for families or recipes.json for cookbook examples. Regenerate with `node scripts/render-docs.mjs`. Inspect the result visually, including arrowheads and text at actual size.
