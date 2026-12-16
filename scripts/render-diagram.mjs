import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { exportDiagram, layoutDiagram } from "../src/diagram.mjs";
import { openRenderer } from "../src/excalidraw/browser.mjs";
import { maxBytes } from "../src/plantuml/source.ts";
import { defaultPreset, presets } from "../src/styles.ts";

import { layoutOptions } from "../src/plantuml/render.mjs";
const help = `Usage: node scripts/render-diagram.mjs input.puml --output file.png [options]
  --output PATH    Write a .png or .svg file
  --preset ID      Drawing style (default: ${defaultPreset.id})
  --scale 1|2|3    PNG scale (default: 2)
  --transparent    Omit the canvas background
  --json           Print a single JSON result or error to stdout
  --list-presets   Print available preset IDs
  --help           Show this help`;

// Select the error format even when argument parsing fails.
const args = process.argv.slice(2);
const end = args.indexOf("--");
const json = (end < 0 ? args : args.slice(0, end)).includes("--json");

function report(result, text) {
  console.log(json ? JSON.stringify({ success: true, ...result }) : text);
}

function parseCommand() {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      output: { type: "string" },
      preset: { type: "string", default: defaultPreset.id },
      scale: { type: "string", default: "2" },
      transparent: { type: "boolean", default: false },
      json: { type: "boolean" },
      "list-presets": { type: "boolean" },
      help: { type: "boolean" },
    },
  });
  if (values.help || values["list-presets"]) return values;

  const [input] = positionals;
  if (positionals.length !== 1 || extname(input).toLowerCase() !== ".puml")
    throw Error("Expected one .puml input file. See --help.");
  const format = extname(values.output ?? "").toLowerCase();
  if (format !== ".png" && format !== ".svg")
    throw Error("Specify --output with a .png or .svg extension.");
  const preset = presets.find(({ id }) => id === values.preset);
  if (!preset)
    throw Error(`Unknown preset: ${values.preset}. See --list-presets.`);
  if (!["1", "2", "3"].includes(values.scale))
    throw Error("Expected --scale 1, 2 or 3.");

  return { ...values, input, format, preset };
}

function readSource(input) {
  const file = statSync(input);
  if (!file.isFile() || file.size > maxBytes)
    throw Error("Expected a regular file of at most 32 KiB.");
  return readFileSync(input, "utf8");
}

async function render(source, { preset, scale, transparent }) {
  const style = {
    ...preset.style,
    semantic: true,
    hierarchy: true,
    spacing: "normal",
  };
  const svg = await layoutDiagram(source, layoutOptions(style));
  const renderer = await openRenderer();
  try {
    return await exportDiagram(renderer, svg, {
      source,
      style,
      scale: Number(scale),
      transparent,
    });
  } finally {
    await renderer.close();
  }
}

async function main() {
  const start = performance.now();
  let code = "INVALID_ARGUMENTS";
  try {
    const command = parseCommand();
    if (command.help) return report({ help }, help);
    if (command["list-presets"]) {
      const ids = presets.map(({ id }) => id);
      return report({ presets: ids }, ids.join("\n"));
    }

    code = "INPUT_ERROR";
    const source = readSource(command.input);
    code = "RENDER_ERROR";
    const result = await render(source, command);
    const png = command.format === ".png";
    const data = png ? Buffer.from(result.png, "base64") : result.svg;
    const size = png
      ? { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
      : result.svgSize;

    code = "OUTPUT_ERROR";
    const output = resolve(command.output);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, data);
    report(
      {
        source: command.input,
        output: command.output,
        preset: command.preset.id,
        ...size,
        durationMs: Math.round(performance.now() - start),
        warnings: [],
      },
      output,
    );
  } catch (error) {
    process.exitCode = 1;
    if (!json) return console.error(`SketchUML: ${error.message}`);
    if (["INVALID_SOURCE", "PLANTUML_SYNTAX_ERROR"].includes(error.code))
      code = error.code;
    console.log(
      JSON.stringify({
        success: false,
        error: { code, line: error.line, message: error.message },
      }),
    );
  }
}

await main();
