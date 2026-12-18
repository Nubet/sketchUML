#!/usr/bin/env node
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { createNodeRenderer } from "../src/runtime/node.mjs";
import { validateOverrides } from "../src/elements/overrides.ts";
import { maxBytes } from "../src/plantuml/source.ts";
import { defaultPreset, presets } from "../src/styles.ts";
import { looks, schemes } from "../src/visual.ts";
import { choices, styleOptions, resolveOptions } from "./diagram-options.mjs";

const help = `Usage: node scripts/render-diagram.mjs input.puml --output file.png [options]
  --list-elements  List addressable text labels without exporting
  --overrides FILE  Apply versioned per-label text color and size overrides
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
  --config FILE    Load {preset, style, scale, transparent} JSON
  --print-config   Resolve settings without rendering (no source/output needed)
  --save-config FILE  Save resolved settings after a successful render
  --list-options   Discover all supported values (use --json for agents)
  --theme NAME     light or dark
  --drawing NAME   Architect, Artist or Cartoonist
  --font NAME      Excalifont, Nunito, "Lilita One", "Comic Shanns"
  --font-size N    Supported size from --list-options
  --fill NAME      solid, hachure, cross-hatch or zigzag
  --stroke-width N  Supported width from --list-options
  --stroke-style NAME  solid, dashed or dotted
  --edges NAME     sharp or round
  --stroke-color COLOR / --background-color COLOR / --canvas-color COLOR
                   Excalidraw palette colors from --list-options
  --opacity N      Integer 0..100
  --color-mode MODE  roles or uniform
  --hierarchy MODE  on or off
  --background MODE  opaque or transparent (also overrides config)
  --role-fill ROLE=FILL / --role-edges ROLE=EDGES  Repeat per role
  --help           Show this help

Precedence: preset defaults < config style < visual < explicit style flags.
Scheme uses the final theme; role overrides apply last. Paths use current directory.
Example: --preset artist-light --visual mixed --scheme ocean --font Nunito
         --role-fill storage=cross-hatch --role-edges service=round
Config style accepts every DiagramStyle field, including both role palettes.`;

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
      ...styleOptions,
      "list-elements": { type: "boolean" },
      overrides: { type: "string" },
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
      preset: { type: "string" },
      scale: { type: "string" },
      transparent: { type: "boolean" },
      json: { type: "boolean" },
      "list-presets": { type: "boolean" },
      help: { type: "boolean" },
    },
  });
  if (values.help || values["list-presets"] || values["list-options"])
    return values;
  const settings = resolveOptions(values);
  if (values["print-config"]) return { ...values, ...settings };

  const [input] = positionals;
  if (
    values.source === undefined
      ? positionals.length !== 1 ||
        (input !== "-" && extname(input).toLowerCase() !== ".puml")
      : positionals.length !== 0
  )
    throw Error("Expected one .puml input file. See --help.");
  if (values.overrides) {
    const overrides = JSON.parse(readFileSync(values.overrides, "utf8"));
    validateOverrides(overrides);
    values.overrides = overrides;
  }
  const format = extname(values.output ?? "").toLowerCase();
  if (
    !values["list-elements"] &&
    ![".png", ".svg", ".excalidraw"].includes(format)
  )
    throw Error("Specify --output with a .png, .svg or .excalidraw extension.");
  return { ...values, ...settings, input: input ?? "<inline>", format };
}

function readSource(input) {
  if (input === "-") return readFileSync(0, "utf8");
  const file = statSync(input);
  if (!file.isFile() || file.size > maxBytes)
    throw Error("Expected a regular file of at most 32 KiB.");
  return readFileSync(input, "utf8");
}

async function render(source, { style, scale, transparent, overrides }) {
  const renderer = await createNodeRenderer();
  const input = { source, style, scale: Number(scale), transparent, overrides };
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

    if (command["list-options"])
      return report({ options: choices }, JSON.stringify(choices, null, 2));
    const config = {
      preset: command.preset.id,
      style: command.style,
      scale: command.scale,
      transparent: command.transparent,
    };
    if (command["print-config"])
      return report({ config }, JSON.stringify(config, null, 2));

    code = "INPUT_ERROR";
    const source = command.source ?? readSource(command.input);
    code = "RENDER_ERROR";
    const { renderer, input, scene } = await render(source, command);
    if (command["list-elements"])
      return report(
        { elements: scene.labels, warnings: scene.warnings },
        JSON.stringify(scene.labels, null, 2),
      );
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
    if (command["save-config"]) {
      const target = resolve(command["save-config"]);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, JSON.stringify(config, null, 2) + "\n");
    }
    report(
      {
        source: command.input,
        output: command.output,
        preset: command.preset.id,
        ...size,
        durationMs: Math.round(performance.now() - start),
        warnings: scene.warnings,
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
