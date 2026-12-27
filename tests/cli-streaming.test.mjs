import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { parseCommand } from "../cli/arguments.mjs";

const source = "@startuml\nAlice -> Bob: Hello\nBob --> Alice: Ready\n@enduml";

test("CLI validates stdout streaming and PNG dimension cap arguments", () => {
  assert.throws(
    () => parseCommand(["-", "-o", "-"]),
    /Specify --format png, svg or excalidraw/,
  );
  assert.throws(
    () => parseCommand(["-", "-o", "-", "--format", "svg", "--json"]),
    /cannot be combined with --json/,
  );
  assert.throws(
    () => parseCommand(["-", "-o", "out.png", "--max-width", "0"]),
    /--max-width/,
  );
  assert.throws(
    () => parseCommand(["-", "-o", "out.png", "--max-height", "13000"]),
    /--max-height/,
  );
  assert.equal(
    parseCommand(["-", "-o", "-", "--format", "svg"]).format,
    ".svg",
  );
});

test("CLI streams raw SVG, Excalidraw and capped PNG to stdout", () => {
  const run = (args) =>
    spawnSync(process.execPath, ["scripts/render-diagram.mjs", ...args], {
      input: source,
      maxBuffer: 20 * 1024 * 1024,
    });

  const svg = run(["-", "-o", "-", "--format", "svg"]);
  assert.equal(svg.status, 0, svg.stderr.toString());
  assert.match(svg.stdout.toString("utf8"), /^<svg\b/);

  const scene = run(["-", "-o", "-", "--format", "excalidraw"]);
  assert.equal(scene.status, 0, scene.stderr.toString());
  assert.equal(JSON.parse(scene.stdout.toString("utf8")).type, "excalidraw");

  const png = run([
    "-",
    "-o",
    "-",
    "--format",
    "png",
    "--scale",
    "3",
    "--max-width",
    "240",
  ]);
  assert.equal(png.status, 0, png.stderr.toString());
  assert.equal(png.stdout.toString("ascii", 1, 4), "PNG");
  assert.ok(png.stdout.readUInt32BE(16) <= 240);
});
