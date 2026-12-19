# CLI validation and output policy

Use `--check` to validate PlantUML, generate layout and prepare the Excalidraw scene without exporting a diagram. It accepts a file, stdin (`-`) or inline `--source`. Runtime initialization may populate `.cache/runtime/`. Export-specific limits, including raster dimensions, are checked during export.

```sh
npm run --silent render:diagram -- diagram.puml --check --json
npm run --silent render:diagram -- diagram.puml --check --strict
npm run --silent render:diagram -- diagram.puml -o diagram.svg --force
```

Existing output and saved configuration files require `--force` (`-f`). Source and destination paths must differ. Each forced write uses a temporary file in the destination directory and a rename. Diagram and configuration writes are individually committed, so a configuration write failure can leave a successfully exported diagram. Exclusive creation protects new destinations against concurrent writers.

`--check` rejects `--output`, `--save-config`, `--force` and `--list-elements`. `--strict` fails before export when the scene contains warnings. Exit status is 0 for success and 1 for failure.

Warnings are structured objects with `code`, `severity`, `message` and optional `elementId` or `line`. Current codes are `UNMATCHED_OVERRIDE` and `EMPTY_DIAGRAM`. CLI and browser share these objects. Additional codes should be introduced alongside actual detection and regression tests.

Human-readable warnings go to stderr. JSON mode emits a single object on stdout, including warnings on strict failures. Error codes include `OUTPUT_EXISTS`, `OUTPUT_CONFLICT` and `WARNINGS_AS_ERRORS`.

The CLI entry point delegates to command execution. Argument parsing, input reading and output policy are separate modules. Execution accepts a renderer factory for testing. Renderers return diagnostics without importing CLI flags or filesystem policy.
