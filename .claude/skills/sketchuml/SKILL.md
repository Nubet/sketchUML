---
name: sketchuml
description: Create or update UML diagrams from code, requirements or PlantUML files. Use for sketch-style diagrams, .puml generation and PNG or SVG exports with SketchUML presets.
---

# SketchUML

1. Identify the requested scope and output. Inspect relevant declarations, call sites
   and tests. When given an existing `.puml` for rendering, preserve its contents.
2. Follow the [diagram standards](references/diagram-standards.md). For new diagrams,
   save `docs/diagrams/<topic>.puml` in the target project unless directed otherwise.
   See [examples](references/examples.md) for a starting point.
3. Use the SketchUML checkout as `SKETCHUML_HOME`. In SketchUML itself, set
   `export SKETCHUML_HOME="$PWD"` at its root. In another repository, use the
   configured path or ask for it. If dependencies are missing, run `npm ci` in
   the SketchUML checkout. Check its README for system prerequisites.
4. From the target project, adapt these commands to the requested files and preset:

   ```sh
   node "$SKETCHUML_HOME/scripts/render-diagram.mjs" --list-presets
   node "$SKETCHUML_HOME/scripts/render-diagram.mjs" docs/diagrams/orders.puml \
     --output docs/diagrams/orders.png --preset artist-light --json
   ```

   Default to PNG at scale 2. Use `.svg` for vector output, `--transparent` for
   no canvas background, and `--scale 1` or `--scale 3` for smaller or larger PNGs.

5. Parse stdout as JSON. Check `success` and the exit status. Use `error.code`
   and `error.line` to fix PlantUML syntax errors, or split oversized
   diagrams and retry. A previous export may still exist after failure.
   Inspect the image if possible for clipping, overlapping text and arrow direction.
6. Report the source and successful exports, preset, assumptions and checks performed.
