import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const cli = join(import.meta.dirname, "../scripts/render-diagram.mjs");
const input = "diagram source.puml";

function workspace(t) {
  const cwd = mkdtempSync(join(tmpdir(), "sketchuml-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (...args) =>
    spawnSync(process.execPath, [cli, ...args], {
      cwd,
      encoding: "utf8",
      timeout: 30000,
    });
  return { cwd, run };
}

test("render from another project and scale the raster export", (t) => {
  const { cwd, run } = workspace(t);
  writeFileSync(join(cwd, input), "@startuml\nAlice -> Bob: Hello\n@enduml");
  function render(output, ...options) {
    const result = run(input, "--output", output, ...options);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), join(cwd, output));
    return readFileSync(join(cwd, output));
  }
  const svg = render("out/test.svg", "--transparent").toString();
  assert.match(svg, /<svg .*svg-source:excalidraw/);
  assert.match(svg, />Hello<\/text>/);
  assert.doesNotMatch(svg, /<rect [^>]*width="100%"/);
  const png = render("out/test.png", "--preset", "artist-dark", "--scale", "3");
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  const width = Number(/width="([\d.]+)"/.exec(svg)[1]);
  assert.ok(Math.abs(png.readUInt32BE(16) - width * 3) <= 3);
});

test("report input errors without replacing an earlier export", (t) => {
  const { cwd, run } = workspace(t);
  const output = "previous.png";
  writeFileSync(join(cwd, output), "original");
  function fails(pattern, ...options) {
    const result = run(input, "--output", output, ...options);
    assert.equal(result.status, 1);
    assert.match(result.stderr, pattern);
    assert.equal(readFileSync(join(cwd, output), "utf8"), "original");
  }
  fails(/Unknown preset/, "--preset", "missing");
  fails(/--scale/, "--scale", "4");
  writeFileSync(join(cwd, input), "@startuml\n!include other.puml\n@enduml");
  fails(/preprocessing/);
  writeFileSync(
    join(cwd, input),
    "@startuml\nA -> B\ninvalid syntax here\n@enduml",
  );
  fails(/line 3/);
});
