---
title: "Node and Python clients"
description: "These Node.js and Python examples show how to call SketchUML from a script and check whether rendering succeeded. Run them from the repository root. The Node example also demonstrates why an existing output file does not prove that the latest render worked."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Node and Python clients

These Node.js and Python examples show how to call SketchUML from a script and check whether rendering succeeded. Run them from the repository root. The Node example also demonstrates why an existing output file does not prove that the latest render worked.

## Node with a stale-file test

Save as `render-orders.mjs` and run `node render-orders.mjs`. The second call deliberately omits the closing line. Only the successful call can return a publishable result.

```js
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import assert from "node:assert/strict"

const output = join(mkdtempSync(join(tmpdir(), "orders-")), "orders.png")
function render(source) {
  const run = spawnSync(process.execPath, [
    "scripts/render-diagram.mjs", "--source", source,
    "--output", output, "--force", "--json"
  ], { encoding: "utf8", timeout: 30000 })
  if (run.error) throw run.error
  if (!run.stdout) throw Error(run.stderr || "No renderer response")
  const result = JSON.parse(run.stdout)
  if (run.status !== 0 || !result.success)
    throw Error(result.error?.code || "Render failed")
  assert.equal(result.output, output)
  assert.ok(result.width > 0 && result.height > 0)
  return result
}
const ok = render(readFileSync("docs/orders.puml", "utf8"))
const before = readFileSync(output)
assert.throws(() => render("@startuml"), /INVALID_SOURCE/)
assert.deepEqual(readFileSync(output), before)
console.log(ok.output)
```

## Python with stdin

Save as `render_orders.py` and run `python render_orders.py`. The temporary SVG disappears after the block. Copy it to the destination inside the block only after validation.

```python
import json
import subprocess
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as folder:
    target = Path(folder) / "orders.svg"
    run = subprocess.run(
        ["node", "scripts/render-diagram.mjs", "-", "--output", str(target), "--json"],
        input=Path("docs/orders.puml").read_bytes(),
        capture_output=True, timeout=30
    )
    if not run.stdout:
        raise RuntimeError(run.stderr.decode("utf-8", errors="replace"))
    result = json.loads(run.stdout)
    if run.returncode or not result.get("success"):
        raise RuntimeError(result.get("error", result))
    if result["output"] != str(target) or not target.stat().st_size:
        raise RuntimeError("Unexpected export")
    print(result["width"], result["height"])
```

## Decide when to retry

For syntax errors edit the source before retrying. For oversized raster output retry once at scale one. For invalid options rediscover values. Surface a timeout or non-JSON result separately from [renderer errors](responses.md). Never publish an artifact from a failed attempt.
