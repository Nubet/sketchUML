import { readFileSync } from "node:fs";
import {
  drawings,
  fonts,
  fills,
  strokes,
  edges,
  sizes,
  widths,
  palette,
  presets,
  defaultPreset,
  presentationDefaults,
  isStyle,
} from "../src/styles.ts";
import { roles, paletteKey, validPalette } from "../src/semantic.ts";
import { looks, schemes, schemeColors, visualStyle } from "../src/visual.ts";

const fields = {
  theme: "theme",
  drawing: "roughness",
  font: "fontFamily",
  "font-size": "fontSize",
  fill: "fillStyle",
  "stroke-width": "strokeWidth",
  "stroke-style": "strokeStyle",
  edges: "edges",
  "stroke-color": "strokeColor",
  "background-color": "backgroundColor",
  "canvas-color": "canvasColor",
  opacity: "opacity",
  spacing: "spacing",
  routing: "routing",
  padding: "padding",
};
const numeric = new Set(["fontSize", "strokeWidth", "opacity", "padding"]);
export const styleOptions = {
  ...Object.fromEntries(
    Object.keys(fields).map((key) => [key, { type: "string" }]),
  ),
  config: { type: "string" },
  "print-config": { type: "boolean" },
  "save-config": { type: "string" },
  "list-options": { type: "boolean" },
  "role-fill": { type: "string", multiple: true },
  "role-edges": { type: "string", multiple: true },
  "color-mode": { type: "string" },
  hierarchy: { type: "string" },
  background: { type: "string" },
};
export const choices = {
  presets: presets.map((p) => p.id),
  visual: Object.keys(looks),
  scheme: schemes,
  theme: ["light", "dark"],
  drawing: Object.keys(drawings),
  font: Object.keys(fonts),
  "font-size": sizes,
  fill: fills,
  "stroke-width": widths,
  "stroke-style": strokes,
  edges,
  colors: palette,
  roles,
  "color-mode": ["roles", "uniform"],
  hierarchy: ["on", "off"],
  background: ["opaque", "transparent"],
  spacing: ["compact", "normal", "wide"],
  routing: ["auto", "polyline"],
  padding: { min: 0, max: 128 },
  opacity: { min: 0, max: 100 },
  scale: [1, 2, 3],
};
const object = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
function known(value, keys, label) {
  if (!object(value)) throw Error(`${label} must be a JSON object`);
  for (const key of Object.keys(value))
    if (!keys.includes(key)) throw Error(`Unknown ${label} field: ${key}`);
}
export function resolveOptions(values) {
  const config = values.config
    ? JSON.parse(readFileSync(values.config, "utf8"))
    : {};
  known(config, ["preset", "style", "scale", "transparent"], "config");
  const preset = presets.find(
    (p) => p.id === (values.preset ?? config.preset ?? defaultPreset.id),
  );
  if (!preset)
    throw Error(
      `Unknown preset: ${values.preset ?? config.preset}. See --list-presets.`,
    );
  const style = {
    ...preset.style,
    ...(values.classic ? {} : presentationDefaults),
  };
  if (config.style !== undefined) {
    known(
      config.style,
      [
        ...Object.keys(style),
        "visual",
        "roleFills",
        "roleEdges",
        "rolePalette",
        "darkRolePalette",
        "paperInk",
        "semantic",
        "hierarchy",
        "spacing",
        "routing",
        "padding",
      ],
      "style",
    );
    const { visual } = config.style;
    if (typeof visual === "string" && Object.hasOwn(looks, visual))
      Object.assign(style, visualStyle(visual));
    Object.assign(style, config.style);
    if (!isStyle(style))
      throw Error("Invalid config style. See --list-options.");
  }
  if (values.visual !== undefined) {
    if (!Object.hasOwn(looks, values.visual))
      throw Error("Unknown visual style");
    Object.assign(style, visualStyle(values.visual));
  }
  for (const [flag, field] of Object.entries(fields)) {
    if (values[flag] === undefined) continue;
    const value = values[flag];
    style[field] =
      field === "roughness"
        ? drawings[value]
        : field === "fontFamily"
          ? fonts[value]
          : numeric.has(field)
            ? value.trim()
              ? Number(value)
              : NaN
            : value;
  }
  if (values["color-mode"] !== undefined) {
    if (!choices["color-mode"].includes(values["color-mode"]))
      throw Error("Expected --color-mode roles or uniform");
    style.semantic = values["color-mode"] === "roles";
  }
  if (values.uniform) style.semantic = false;
  if (values.hierarchy !== undefined) {
    if (!["on", "off"].includes(values.hierarchy))
      throw Error("Expected --hierarchy on or off");
    style.hierarchy = values.hierarchy === "on";
  }
  if (values["flat-text"]) style.hierarchy = false;
  if (values.scheme !== undefined) {
    if (!schemes.includes(values.scheme) || !style.semantic)
      throw Error("Choose a valid role scheme with role colors enabled");
    style[paletteKey(style.theme)] = schemeColors(values.scheme, style.theme);
  }
  if (values.palette !== undefined) {
    const custom = JSON.parse(readFileSync(values.palette, "utf8"));
    if (!validPalette(custom)) throw Error("Invalid palette");
    const key = paletteKey(style.theme);
    style[key] = { ...style[key], ...custom };
  }
  for (const [flag, field] of [
    ["role-fill", "roleFills"],
    ["role-edges", "roleEdges"],
  ]) {
    for (const entry of values[flag] ?? []) {
      const [role, value, extra] = entry.split("=");
      if (!roles.includes(role) || !value || extra !== undefined)
        throw Error(`Expected --${flag} ROLE=VALUE. See --list-options.`);
      style[field] = { ...style[field], [role]: value };
    }
  }
  const scale =
    values.scale !== undefined ? Number(values.scale) : (config.scale ?? 2);
  if (![1, 2, 3].includes(scale)) throw Error("Expected --scale 1, 2 or 3.");
  let transparent = values.transparent ?? config.transparent ?? false;
  if (typeof transparent !== "boolean")
    throw Error("Config transparent must be boolean");
  if (values.background !== undefined) {
    if (!choices.background.includes(values.background))
      throw Error("Expected --background opaque or transparent");
    transparent = values.background === "transparent";
  }
  if (values["paper-ink"]) style.paperInk = true;
  if (
    style.paperInk &&
    (!transparent || style.theme !== "dark" || !style.semantic)
  )
    throw Error(
      "--paper-ink requires --transparent and a semantic dark preset.",
    );
  if (!isStyle(style))
    throw Error(
      "Invalid style option. See --list-options for supported values.",
    );
  return { preset, style, scale, transparent };
}
