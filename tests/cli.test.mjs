import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const cli = join(import.meta.dirname, "../scripts/render-diagram.mjs");
const input = "diagram source.puml";
test("render inline source without a web application", (t) => {
  const { run, cwd } = workspace(t);
  const result = run(
    "--source",
    "@startuml\nA -> B: Inline\n@enduml",
    "--output",
    "inline.svg",
    "--json",
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    readFileSync(join(cwd, "inline.svg"), "utf8"),
    />Inline<\/text>/,
  );
});

function workspace(t) {
  const cwd = mkdtempSync(join(realpathSync.native(tmpdir()), "sketchuml-"));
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

test("JSON reports dimensions of the actual export", (t) => {
  const { cwd, run } = workspace(t);
  writeFileSync(join(cwd, input), "@startuml\nAlice -> Bob: Hello\n@enduml");
  for (const output of ["diagram.png", "diagram.svg"]) {
    const result = run(input, "--output", output, "--scale", "3", "--json");
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.success, true);
    assert.equal(report.source, input);
    assert.equal(report.output, output);
    assert.equal(report.preset, "artist-light");
    assert.ok(report.durationMs >= 0);
    assert.deepEqual(report.warnings, []);
    const bytes = readFileSync(join(cwd, output));
    if (output.endsWith(".png")) {
      assert.equal(report.width, bytes.readUInt32BE(16));
      assert.equal(report.height, bytes.readUInt32BE(20));
    } else {
      assert.equal(report.width, Number(/width="([\d.]+)"/.exec(bytes)[1]));
      assert.equal(report.height, Number(/height="([\d.]+)"/.exec(bytes)[1]));
    }
  }
});

test("JSON distinguishes argument, file, validation and syntax errors", (t) => {
  const { cwd, run } = workspace(t);
  function fails(code, ...args) {
    const result = run(input, "--output", "test.png", ...args, "--json");
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout);
    assert.equal(report.success, false);
    assert.equal(report.error.code, code);
    assert.ok(report.error.message);
    return report.error;
  }
  fails("INVALID_ARGUMENTS", "--unknown");
  fails("INPUT_ERROR");
  writeFileSync(join(cwd, input), "@startuml\n!include other.puml\n@enduml");
  fails("INVALID_SOURCE");
  writeFileSync(join(cwd, input), "@startuml\nA -> B\nbad syntax\n@enduml");
  assert.equal(fails("PLANTUML_SYNTAX_ERROR").line, 3);
});

test("report input errors without replacing an earlier export", (t) => {
  const { cwd, run } = workspace(t);
  const output = "previous.png";
  writeFileSync(join(cwd, output), "original");
  function fails(pattern, ...options) {
    const result = run(input, "--output", output, "--force", ...options);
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

test("agents discover settings and replay a fully customized export", (t) => {
  const { cwd, run } = workspace(t);
  const discovery = run("--list-options", "--json");
  assert.equal(discovery.status, 0, discovery.stderr);
  assert.ok(JSON.parse(discovery.stdout).options.roles.includes("storage"));
  const result = run(
    "--source",
    "@startuml\nclass Database\n@enduml",
    "--output",
    "custom.excalidraw",
    "--visual",
    "mixed",
    "--scheme",
    "ocean",
    "--drawing",
    "Architect",
    "--font",
    "Nunito",
    "--stroke-style",
    "dashed",
    "--role-fill",
    "storage=cross-hatch",
    "--save-config",
    "settings.json",
    "--json",
  );
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const config = JSON.parse(readFileSync(join(cwd, "settings.json"), "utf8"));
  assert.equal(config.style.roleFills.storage, "cross-hatch");
  const printed = run("--config", "settings.json", "--print-config", "--json");
  assert.equal(printed.status, 0, printed.stdout + printed.stderr);
  assert.deepEqual(JSON.parse(printed.stdout).config, config);
  const replay = run(
    "--source",
    "@startuml\nclass Database\n@enduml",
    "--output",
    "replay.excalidraw",
    "--config",
    "settings.json",
    "--json",
  );
  assert.equal(replay.status, 0, replay.stdout + replay.stderr);
  const scene = (name) =>
    JSON.parse(readFileSync(join(cwd, name), "utf8")).elements.map(
      ({
        type,
        strokeColor,
        backgroundColor,
        fillStyle,
        strokeStyle,
        roughness,
        fontFamily,
        roundness,
      }) => ({
        type,
        strokeColor,
        backgroundColor,
        fillStyle,
        strokeStyle,
        roughness,
        fontFamily,
        roundness,
      }),
    );
  assert.deepEqual(scene("replay.excalidraw"), scene("custom.excalidraw"));
  assert.ok(
    scene("custom.excalidraw").some((e) => e.fillStyle === "cross-hatch"),
  );
  assert.ok(scene("custom.excalidraw").some((e) => e.strokeStyle === "dashed"));
});

test("partial config uses visual defaults while explicit shape fields survive", (t) => {
  const { cwd, run } = workspace(t);
  function resolve(style) {
    writeFileSync(join(cwd, "style.json"), JSON.stringify({ style }));
    const result = run("--config", "style.json", "--print-config");
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout).style;
  }
  const visual = "crosshatch";
  assert.deepEqual(
    resolve({ visual }),
    JSON.parse(run("--visual", visual, "--print-config").stdout).style,
  );
  const overrides = {
    fillStyle: "solid",
    edges: "sharp",
    roleFills: { storage: "zigzag" },
  };
  assert.deepEqual(resolve({ visual, ...overrides }), {
    ...resolve({ visual }),
    ...overrides,
  });
});

test("protect outputs and validate diagrams without export", (t) => {
  const { cwd, run } = workspace(t);
  const source = "@startuml\nA -> B: Hello\n@enduml";
  writeFileSync(join(cwd, "existing.svg"), "previous");
  const blocked = run("--source", source, "-o", "existing.svg", "--json");
  assert.equal(JSON.parse(blocked.stdout).error.code, "OUTPUT_EXISTS");
  assert.equal(readFileSync(join(cwd, "existing.svg"), "utf8"), "previous");
  const forced = run(
    "--source",
    source,
    "-o",
    "existing.svg",
    "--force",
    "--json",
  );
  assert.equal(forced.status, 0, forced.stdout);
  const checked = run("--source", source, "--check", "--json");
  assert.equal(checked.status, 0, checked.stdout);
  assert.equal(JSON.parse(checked.stdout).mode, "check");
  writeFileSync(
    join(cwd, "edits.json"),
    JSON.stringify({ version: 1, elements: { missing: { color: "#1971c2" } } }),
  );
  const warning = run(
    "--source",
    source,
    "--check",
    "--overrides",
    "edits.json",
    "--json",
  );
  assert.equal(warning.status, 0, warning.stdout);
  assert.equal(
    JSON.parse(warning.stdout).warnings[0].code,
    "UNMATCHED_OVERRIDE",
  );
  const strict = run(
    "--source",
    source,
    "--overrides",
    "edits.json",
    "--strict",
    "--check",
    "--json",
  );
  assert.equal(JSON.parse(strict.stdout).error.code, "WARNINGS_AS_ERRORS");
});
