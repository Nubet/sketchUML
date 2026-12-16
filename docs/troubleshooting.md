---
title: "Troubleshooting"
description: "Troubleshooting for the SketchUML renderer and editor."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Troubleshooting

| Symptom | Check / action |
| --- | --- |
| CLI fails at startup | Node version, npm ci, writable .cache/runtime |
| Invalid arguments | Run --help and --list-options; quote fonts containing spaces |
| Invalid config | JSON types, unknown fields, supported style values; config validates before overrides |
| Syntax error | Inspect reported line and previous statement; keep one start/end pair |
| External-resource rejection | Inline definitions; remove preprocessing, image and URL references |
| No palette difference | Ensure role mode, matching inferred roles and visible filled elements |
| Uniform colors ignore scheme | Schemes require semantic roles; use --color-mode roles |
| Unexpected saved style after preset change | Resolved config retains explicit style values; remove those fields or override flags |
| Paper-ink rejected | Requires dark theme, role colors and transparent export |
| Transparent PNG still has filled shapes | Transparency removes canvas only; shape fills are separate |
| Large export fails | Reduce --scale or split source |
| Old output remains after failure | Check exit status/JSON success; do not rely on file existence |
| Visual baseline mismatch | Verify recorded platform before changing snapshots |

When reporting a problem include Node/platform, exact invocation, minimal PlantUML, config, error JSON and expected versus actual output. Avoid including private application data.
