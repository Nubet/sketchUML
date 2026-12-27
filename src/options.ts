import type { Diagnostic } from "./diagnostics.ts";
import {
  paletteKey,
  roles,
  validPalette,
  type Role,
  type RolePalette,
} from "./semantic.ts";
import {
  defaultPreset,
  drawings,
  edges,
  fills,
  fonts,
  isStyle,
  palette,
  presentationDefaults,
  presets,
  sizes,
  strokes,
  widths,
  type DiagramStyle,
} from "./styles.ts";
import {
  looks,
  schemeColors,
  schemes,
  visualStyle,
  type Look,
} from "./visual.ts";

export type SketchUMLErrorCode =
  | "INVALID_ARGUMENTS"
  | "INPUT_ERROR"
  | "INVALID_SOURCE"
  | "PLANTUML_SYNTAX_ERROR"
  | "RENDER_ERROR"
  | "OUTPUT_ERROR"
  | "OUTPUT_EXISTS"
  | "OUTPUT_CONFLICT"
  | "WARNINGS_AS_ERRORS";

export class SketchUMLError extends Error {
  readonly code: SketchUMLErrorCode;
  readonly line?: number;
  readonly warnings?: Diagnostic[];

  constructor(
    code: SketchUMLErrorCode,
    message: string,
    extra: { line?: number; warnings?: Diagnostic[]; cause?: unknown } = {},
  ) {
    super(
      message,
      extra.cause === undefined ? undefined : { cause: extra.cause },
    );
    this.name = "SketchUMLError";
    this.code = code;
    if (extra.line !== undefined) this.line = extra.line;
    if (extra.warnings !== undefined) this.warnings = extra.warnings;
  }
}

export interface StyleConfigFile {
  preset?: string;
  style?: Partial<DiagramStyle>;
  scale?: 1 | 2 | 3;
  transparent?: boolean;
}

export interface SketchUMLStyleOptions {
  config?: StyleConfigFile;
  preset?: string;
  classic?: boolean;
  visual?: Look;
  theme?: DiagramStyle["theme"];
  drawing?: keyof typeof drawings;
  font?: keyof typeof fonts;
  fontSize?: number;
  fill?: DiagramStyle["fillStyle"];
  strokeWidth?: number;
  strokeStyle?: DiagramStyle["strokeStyle"];
  edges?: DiagramStyle["edges"];
  strokeColor?: string;
  backgroundColor?: string;
  canvasColor?: string;
  opacity?: number;
  spacing?: DiagramStyle["spacing"];
  routing?: DiagramStyle["routing"];
  padding?: number;
  semantic?: boolean;
  hierarchy?: boolean;
  scheme?: string;
  palette?: RolePalette;
  roleFills?: DiagramStyle["roleFills"];
  roleEdges?: DiagramStyle["roleEdges"];
  scale?: 1 | 2 | 3;
  transparent?: boolean;
  paperInk?: boolean;
}

export interface ResolvedStyle {
  preset: (typeof presets)[number];
  style: DiagramStyle;
  scale: 1 | 2 | 3;
  transparent: boolean;
}

export const styleChoices = {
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

const styleKeys = [
  ...Object.keys(defaultPreset.style),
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
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function assertKnownKeys(
  value: unknown,
  keys: readonly string[],
  label: string,
): asserts value is Record<string, unknown> {
  if (!isRecord(value))
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      `${label} must be a JSON object`,
    );
  for (const key of Object.keys(value))
    if (!keys.includes(key))
      throw new SketchUMLError(
        "INVALID_ARGUMENTS",
        `Unknown ${label} field: ${key}`,
      );
}

export function resolveStyle(
  options: SketchUMLStyleOptions = {},
): ResolvedStyle {
  const config = options.config === undefined ? {} : options.config;
  assertKnownKeys(
    config,
    ["preset", "style", "scale", "transparent"],
    "config",
  );

  const presetId =
    options.preset ?? (config.preset as string | undefined) ?? defaultPreset.id;
  const preset = presets.find((p) => p.id === presetId);
  if (!preset)
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      `Unknown preset: ${presetId}. See --list-presets.`,
    );

  const style: DiagramStyle = {
    ...preset.style,
    ...(options.classic ? {} : presentationDefaults),
  };

  if (config.style !== undefined) {
    assertKnownKeys(config.style, styleKeys, "style");
    const visual = config.style.visual;
    if (typeof visual === "string" && Object.hasOwn(looks, visual))
      Object.assign(style, visualStyle(visual as Look));
    const stylePatch = Object.fromEntries(
      Object.entries(config.style).filter(([, value]) => value !== undefined),
    );
    Object.assign(style, stylePatch);
    if (!isStyle(style))
      throw new SketchUMLError(
        "INVALID_ARGUMENTS",
        "Invalid config style. See --list-options.",
      );
  }

  if (options.visual !== undefined) {
    if (!Object.hasOwn(looks, options.visual))
      throw new SketchUMLError("INVALID_ARGUMENTS", "Unknown visual style");
    Object.assign(style, visualStyle(options.visual));
  }

  const overrides: Partial<DiagramStyle> = {};
  if (options.theme !== undefined) overrides.theme = options.theme;
  if (options.drawing !== undefined)
    overrides.roughness = drawings[options.drawing];
  if (options.font !== undefined) overrides.fontFamily = fonts[options.font];
  if (options.fontSize !== undefined) overrides.fontSize = options.fontSize;
  if (options.fill !== undefined) overrides.fillStyle = options.fill;
  if (options.strokeWidth !== undefined)
    overrides.strokeWidth = options.strokeWidth;
  if (options.strokeStyle !== undefined)
    overrides.strokeStyle = options.strokeStyle;
  if (options.edges !== undefined) overrides.edges = options.edges;
  if (options.strokeColor !== undefined)
    overrides.strokeColor = options.strokeColor;
  if (options.backgroundColor !== undefined)
    overrides.backgroundColor = options.backgroundColor;
  if (options.canvasColor !== undefined)
    overrides.canvasColor = options.canvasColor;
  if (options.opacity !== undefined) overrides.opacity = options.opacity;
  if (options.spacing !== undefined) overrides.spacing = options.spacing;
  if (options.routing !== undefined) overrides.routing = options.routing;
  if (options.padding !== undefined) overrides.padding = options.padding;
  Object.assign(style, overrides);

  if (options.semantic !== undefined) style.semantic = options.semantic;
  if (options.hierarchy !== undefined) style.hierarchy = options.hierarchy;

  if (options.scheme !== undefined) {
    if (!schemes.includes(options.scheme) || !style.semantic)
      throw new SketchUMLError(
        "INVALID_ARGUMENTS",
        "Choose a valid role scheme with role colors enabled",
      );
    style[paletteKey(style.theme)] = schemeColors(options.scheme, style.theme);
  }

  if (options.palette !== undefined) {
    if (!validPalette(options.palette))
      throw new SketchUMLError("INVALID_ARGUMENTS", "Invalid palette");
    const key = paletteKey(style.theme);
    style[key] = { ...style[key], ...options.palette };
  }

  if (options.roleFills !== undefined) {
    if (!isRecord(options.roleFills))
      throw new SketchUMLError(
        "INVALID_ARGUMENTS",
        "roleFills must be a plain object.",
      );
    style.roleFills = { ...style.roleFills, ...options.roleFills };
  }
  if (options.roleEdges !== undefined) {
    if (!isRecord(options.roleEdges))
      throw new SketchUMLError(
        "INVALID_ARGUMENTS",
        "roleEdges must be a plain object.",
      );
    style.roleEdges = { ...style.roleEdges, ...options.roleEdges };
  }

  const scale = (
    options.scale !== undefined
      ? options.scale
      : config.scale !== undefined
        ? config.scale
        : 2
  ) as number;
  if (![1, 2, 3].includes(scale))
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      "Expected --scale 1, 2 or 3.",
    );

  const transparent =
    options.transparent !== undefined
      ? options.transparent
      : config.transparent !== undefined
        ? config.transparent
        : false;
  if (typeof transparent !== "boolean")
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      "Config transparent must be boolean",
    );

  if (options.paperInk !== undefined) style.paperInk = options.paperInk;
  if (
    style.paperInk &&
    (!transparent || style.theme !== "dark" || !style.semantic)
  )
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      "--paper-ink requires --transparent and a semantic dark preset.",
    );

  if (!isStyle(style))
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      "Invalid style option. See --list-options for supported values.",
    );

  return { preset, style, scale: scale as 1 | 2 | 3, transparent };
}

export function parseRoleEntries(
  entries: readonly string[],
  flag: string,
): Partial<Record<Role, string>> {
  const result: Partial<Record<Role, string>> = {};
  for (const entry of entries) {
    const [role, value, extra] = entry.split("=");
    if (!roles.includes(role as Role) || !value || extra !== undefined)
      throw new SketchUMLError(
        "INVALID_ARGUMENTS",
        `Expected --${flag} ROLE=VALUE. See --list-options.`,
      );
    result[role as Role] = value;
  }
  return result;
}
