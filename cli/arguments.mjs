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
      format: { type: "string" },
      "max-width": { type: "string" },
      "max-height": { type: "string" },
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
      values.format !== undefined ||
      values["max-width"] !== undefined ||
      values["max-height"] !== undefined ||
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
      "--check cannot be combined with output, format, max-width, max-height, save-config, list-elements or force.",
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
  const toStdout = values.output === "-";
  if (toStdout && values.json)
    throw Error("--output - cannot be combined with --json.");
  const parseDimension = (value, flag) => {
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed))
      throw Error(`Expected --${flag} integer from 1 to 12000.`);
    const n = Number(trimmed);
    if (!Number.isInteger(n) || n < 1 || n > 12000)
      throw Error(`Expected --${flag} integer from 1 to 12000.`);
    return n;
  };
  const maxWidth = parseDimension(values["max-width"], "max-width");
  const maxHeight = parseDimension(values["max-height"], "max-height");
  const explicitFormat =
    values.format !== undefined
      ? `.${values.format.toLowerCase().replace(/^\./, "")}`
      : undefined;
  if (
    explicitFormat !== undefined &&
    ![".png", ".svg", ".excalidraw"].includes(explicitFormat)
  )
    throw Error("Expected --format png, svg or excalidraw.");
  const outputExt =
    toStdout || !values.output ? "" : extname(values.output).toLowerCase();
  if (
    !toStdout &&
    explicitFormat !== undefined &&
    outputExt &&
    outputExt !== explicitFormat
  )
    throw Error(
      `--format ${values.format} does not match output extension ${outputExt}.`,
    );
  const format = toStdout
    ? (explicitFormat ?? "")
    : explicitFormat || outputExt;
  if (
    !values.check &&
    !values["list-elements"] &&
    ![".png", ".svg", ".excalidraw"].includes(format)
  )
    throw Error(
      toStdout
        ? "Specify --format png, svg or excalidraw when using --output -."
        : "Specify --output with a .png, .svg or .excalidraw extension.",
    );
  return {
    ...values,
    ...settings,
    maxWidth,
    maxHeight,
    input: input ?? "<inline>",
    format,
  };
}
