import { readFileSync } from "node:fs";
import {
  parseRoleEntries,
  resolveStyle,
  styleChoices,
} from "../src/options.ts";

const styleFlags = [
  "theme",
  "drawing",
  "font",
  "font-size",
  "fill",
  "stroke-width",
  "stroke-style",
  "edges",
  "stroke-color",
  "background-color",
  "canvas-color",
  "opacity",
  "spacing",
  "routing",
  "padding",
];

export const styleOptions = {
  ...Object.fromEntries(styleFlags.map((key) => [key, { type: "string" }])),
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

export const choices = styleChoices;

function toNumber(value) {
  return value === undefined ? undefined : value.trim() ? Number(value) : NaN;
}

export function resolveOptions(values) {
  const config = values.config
    ? JSON.parse(readFileSync(values.config, "utf8"))
    : undefined;
  const palette =
    values.palette !== undefined
      ? JSON.parse(readFileSync(values.palette, "utf8"))
      : undefined;

  let semantic;
  if (values["color-mode"] !== undefined) {
    if (!choices["color-mode"].includes(values["color-mode"]))
      throw Error("Expected --color-mode roles or uniform");
    semantic = values["color-mode"] === "roles";
  }
  if (values.uniform) semantic = false;

  let hierarchy;
  if (values.hierarchy !== undefined) {
    if (!["on", "off"].includes(values.hierarchy))
      throw Error("Expected --hierarchy on or off");
    hierarchy = values.hierarchy === "on";
  }
  if (values["flat-text"]) hierarchy = false;

  let transparent = values.transparent;
  if (values.background !== undefined) {
    if (!choices.background.includes(values.background))
      throw Error("Expected --background opaque or transparent");
    transparent = values.background === "transparent";
  }

  return resolveStyle({
    config,
    preset: values.preset,
    classic: values.classic,
    visual: values.visual,
    theme: values.theme,
    drawing: values.drawing,
    font: values.font,
    fontSize: toNumber(values["font-size"]),
    fill: values.fill,
    strokeWidth: toNumber(values["stroke-width"]),
    strokeStyle: values["stroke-style"],
    edges: values.edges,
    strokeColor: values["stroke-color"],
    backgroundColor: values["background-color"],
    canvasColor: values["canvas-color"],
    opacity: toNumber(values.opacity),
    spacing: values.spacing,
    routing: values.routing,
    padding: toNumber(values.padding),
    semantic,
    hierarchy,
    scheme: values.scheme,
    palette,
    roleFills: values["role-fill"]
      ? parseRoleEntries(values["role-fill"], "role-fill")
      : undefined,
    roleEdges: values["role-edges"]
      ? parseRoleEntries(values["role-edges"], "role-edges")
      : undefined,
    scale: values.scale !== undefined ? Number(values.scale) : undefined,
    transparent,
    paperInk: values["paper-ink"],
  });
}
