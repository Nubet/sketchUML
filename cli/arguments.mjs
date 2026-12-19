import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { parseArgs } from "node:util";
import { validateOverrides } from "../src/elements/overrides.ts";
import { styleOptions, resolveOptions } from "./options.mjs";
export function parseCommand(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      ...styleOptions,
      "list-elements": { type: "boolean" },
      check: { type: "boolean" },
      strict: { type: "boolean" },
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
      force: { type: "boolean", short: "f" },
      output: { type: "string", short: "o" },
      source: { type: "string" },
      preset: { type: "string" },
      scale: { type: "string" },
      transparent: { type: "boolean" },
      json: { type: "boolean" },
      "list-presets": { type: "boolean" },
      version: { type: "boolean", short: "v" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (
    values.check &&
    (values.output !== undefined ||
      values["save-config"] !== undefined ||
      values["list-elements"] ||
      values.force ||
      values.version ||
      values.help ||
      values["list-presets"] ||
      values["list-options"] ||
      values["print-config"])
  )
    throw Error(
      "--check cannot be combined with output, save-config, list-elements or force.",
    );
  for (const option of ["config", "overrides", "save-config"])
    if (values[option] === "")
      throw Error(`--${option} requires a nonempty file path.`);
  if (
    values.version ||
    values.help ||
    values["list-presets"] ||
    values["list-options"]
  )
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
    !values.check &&
    !values["list-elements"] &&
    ![".png", ".svg", ".excalidraw"].includes(format)
  )
    throw Error("Specify --output with a .png, .svg or .excalidraw extension.");
  return { ...values, ...settings, input: input ?? "<inline>", format };
}
