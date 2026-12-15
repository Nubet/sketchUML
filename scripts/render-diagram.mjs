import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { exportDiagram, layoutDiagram } from "../src/diagram.mjs";
import { openRenderer } from "../src/excalidraw/browser.mjs";
import { maxBytes } from "../src/plantuml/source.ts";
import { defaultPreset, presets } from "../src/styles.ts";

const help = `Usage: node scripts/render-diagram.mjs input.puml --output file.png [options]
  --output PATH    Write a .png or .svg file
  --preset ID      Drawing style (default: ${defaultPreset.id})
  --scale 1|2|3    PNG scale (default: 2)
  --transparent    Omit the canvas background
  --list-presets   Print available preset IDs
  --help           Show this help`;

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      output: { type: "string" },
      preset: { type: "string", default: defaultPreset.id },
      scale: { type: "string", default: "2" },
      transparent: { type: "boolean", default: false },
      "list-presets": { type: "boolean" },
      help: { type: "boolean" },
    },
  });
  if (values.help) return console.log(help);
  if (values["list-presets"]) {
    for (const { id } of presets) console.log(id);
    return;
  }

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

  const file = statSync(input);
  if (!file.isFile() || file.size > maxBytes)
    throw Error("Expected a regular file of at most 32 KiB.");
  const svg = await layoutDiagram(readFileSync(input, "utf8"));
  const renderer = await openRenderer();
  try {
    const result = await exportDiagram(renderer, svg, {
      style: preset.style,
      scale: Number(values.scale),
      transparent: values.transparent,
    });
    const output = resolve(values.output);
    mkdirSync(dirname(output), { recursive: true });
    const data =
      format === ".svg" ? result.svg : Buffer.from(result.png, "base64");
    writeFileSync(output, data);
    console.log(output);
  } finally {
    await renderer.close();
  }
}

try {
  await main();
} catch (error) {
  console.error(`SketchUML: ${error.message}`);
  process.exitCode = 1;
}
