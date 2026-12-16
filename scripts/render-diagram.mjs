#!/usr/bin/env node
import { looks, schemes, schemeColors, visualStyle } from "../src/visual.ts";
import { paletteKey, validPalette } from "../src/semantic.ts";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { createNodeRenderer } from "../src/runtime/node.mjs";
import { maxBytes } from "../src/plantuml/source.ts";
import {
  defaultPreset,
  presets,
  presentationDefaults,
  isStyle,
} from "../src/styles.ts";

const help = `Usage: node scripts/render-diagram.mjs input.puml --output file.png [options]
  --output PATH    Write a .png, .svg or .excalidraw file
  --source TEXT    Render inline PlantUML instead of a file (use - for stdin)
  --preset ID      Drawing style (default: ${defaultPreset.id})
  --visual NAME    ${Object.keys(looks).join(", ")}
  --scheme NAME    ${schemes.join(", ")}
  --classic        Use the original monochrome layout
  --uniform        Disable role colors
  --flat-text      Disable typographic hierarchy
  --palette FILE   JSON role colors as [fill, stroke] pairs
  --spacing MODE   compact, normal or wide
  --routing MODE   auto or polyline
  --padding PX     Outer margin from 0 to 128
  --scale 1|2|3    PNG scale (default: 2)
  --paper-ink      Dark role fills with readable ink on transparent white-page exports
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
      "paper-ink": { type: "boolean" },
      visual: { type: "string" },
      scheme: { type: "string" },
      classic: { type: "boolean" },
      uniform: { type: "boolean" },
      "flat-text": { type: "boolean" },
      palette: { type: "string" },
      spacing: { type: "string" },
      routing: { type: "string" },
      padding: { type: "string" },
      output: { type: "string" },
      source: { type: "string" },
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
  if (
    values.source === undefined
      ? positionals.length !== 1 ||
        (input !== "-" && extname(input).toLowerCase() !== ".puml")
      : positionals.length !== 0
  )
    throw Error("Expected one .puml input file. See --help.");
  const format = extname(values.output ?? "").toLowerCase();
  if (![".png", ".svg", ".excalidraw"].includes(format))
    throw Error("Specify --output with a .png, .svg or .excalidraw extension.");
  const preset = presets.find(({ id }) => id === values.preset);
  if (!preset)
    throw Error(`Unknown preset: ${values.preset}. See --list-presets.`);
  if (!["1", "2", "3"].includes(values.scale))
    throw Error("Expected --scale 1, 2 or 3.");

  const style = {
    ...preset.style,
    ...(values.classic ? {} : presentationDefaults),
  };
  if (values.visual !== undefined) {
    if (!Object.hasOwn(looks, values.visual))
      throw Error("Unknown visual style");
    Object.assign(style, visualStyle(values.visual));
  }
  if (values.scheme !== undefined) {
    if (!schemes.includes(values.scheme) || values.uniform || values.classic)
      throw Error("Choose a valid role scheme with role colors enabled");
    style[paletteKey(style.theme)] = schemeColors(values.scheme, style.theme);
  }
  if (values.uniform) style.semantic = false;
  if (values["flat-text"]) style.hierarchy = false;
  if (values.palette !== undefined) {
    const custom = JSON.parse(readFileSync(values.palette, "utf8"));
    if (!validPalette(custom)) throw Error("Invalid palette");
    const key = paletteKey(style.theme);
    style[key] = { ...style[key], ...custom };
  }
  if (values.spacing !== undefined) style.spacing = values.spacing;
  if (values.routing !== undefined) style.routing = values.routing;
  if (values.padding !== undefined) style.padding = Number(values.padding);
  if (values["paper-ink"]) {
    if (!values.transparent || style.theme !== "dark" || !style.semantic)
      throw Error(
        "--paper-ink requires --transparent and a semantic dark preset.",
      );
    style.paperInk = true;
  }
  if (!isStyle(style))
    throw Error("Invalid palette, routing, spacing or padding. See --help.");
  return { ...values, input: input ?? "<inline>", format, preset, style };
}

function readSource(input) {
  if (input === "-") return readFileSync(0, "utf8");
  const file = statSync(input);
  if (!file.isFile() || file.size > maxBytes)
    throw Error("Expected a regular file of at most 32 KiB.");
  return readFileSync(input, "utf8");
}

async function render(source, { style, scale, transparent }) {
  const renderer = await createNodeRenderer();
  const input = { source, style, scale: Number(scale), transparent };
  const { scene } = await renderer.prepare(input);
  return { renderer, input, scene };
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
    const source = command.source ?? readSource(command.input);
    code = "RENDER_ERROR";
    const { renderer, input, scene } = await render(source, command);
    const png = command.format === ".png";
    const result = await renderer.export(scene, input, command.format.slice(1));
    const data = png ? Buffer.from(await result.arrayBuffer()) : result;
    const size =
      command.format === ".excalidraw"
        ? {}
        : png
          ? { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
          : {
              width: Number(/\bwidth="([\d.]+)"/.exec(result)?.[1]),
              height: Number(/\bheight="([\d.]+)"/.exec(result)?.[1]),
            };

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
