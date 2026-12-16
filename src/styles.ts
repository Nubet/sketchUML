import { looks, type Look } from "./visual.ts";
import { roles, type Role } from "./semantic.ts";
import { validPalette, type RolePalette } from "./semantic.ts";
import {
  applyDarkModeFilter,
  COLOR_PALETTE,
  DEFAULT_ELEMENT_PROPS,
  DEFAULT_FONT_FAMILY,
  DEFAULT_FONT_SIZE,
  FONT_FAMILY,
  FONT_SIZES,
  ROUGHNESS,
  STROKE_WIDTH,
  THEME,
} from "@excalidraw/common";
import { excalidrawPreset, type RenderConfig } from "./config.ts";

export const drawings = {
  Architect: ROUGHNESS.architect,
  Artist: ROUGHNESS.artist,
  Cartoonist: ROUGHNESS.cartoonist,
};
export const themes = { Light: THEME.LIGHT, Dark: THEME.DARK };
export const fonts = {
  Excalifont: FONT_FAMILY.Excalifont,
  Nunito: FONT_FAMILY.Nunito,
  "Lilita One": FONT_FAMILY["Lilita One"],
  "Comic Shanns": FONT_FAMILY["Comic Shanns"],
};
export const fills = ["solid", "hachure", "cross-hatch", "zigzag"] as const;
export const strokes = ["solid", "dashed", "dotted"] as const;
export const edges = ["sharp", "round"] as const;
export const sizes: readonly number[] = Object.values(FONT_SIZES);
export const widths = Object.values(STROKE_WIDTH);
export const palette: readonly string[] = Object.values(COLOR_PALETTE).flat();
type Value<T> = T[keyof T];
export interface DiagramStyle {
  visual?: Look;
  roleFills?: Partial<Record<Role, (typeof fills)[number]>>;
  roleEdges?: Partial<Record<Role, (typeof edges)[number]>>;
  routing?: "auto" | "polyline";
  paperInk?: boolean;
  semantic?: boolean;
  rolePalette?: RolePalette;
  darkRolePalette?: RolePalette;
  hierarchy?: boolean;
  spacing?: "compact" | "normal" | "wide";
  padding?: number;
  roughness: Value<typeof drawings>;
  theme: Value<typeof themes>;
  fillStyle: (typeof fills)[number];
  strokeWidth: number;
  strokeStyle: (typeof strokes)[number];
  edges: (typeof edges)[number];
  strokeColor: string;
  backgroundColor: string;
  canvasColor: string;
  fontFamily: Value<typeof fonts>;
  fontSize: number;
  opacity: number;
}
export const presentationDefaults = {
  semantic: true,
  hierarchy: true,
  spacing: "normal",
  routing: "auto",
  padding: excalidrawPreset.export.padding,
} satisfies Partial<DiagramStyle>;
export const presets = Object.entries(themes).flatMap(([mode, theme]) =>
  Object.entries(drawings).map(([name, roughness]) => {
    const style: DiagramStyle = {
      roughness,
      theme,
      fillStyle: DEFAULT_ELEMENT_PROPS.fillStyle,
      strokeWidth: DEFAULT_ELEMENT_PROPS.strokeWidth,
      strokeStyle: DEFAULT_ELEMENT_PROPS.strokeStyle,
      edges: "sharp",
      strokeColor: DEFAULT_ELEMENT_PROPS.strokeColor,
      // Preserve PlantUML's opaque compartments and the approved SketchUML paper.
      backgroundColor: excalidrawPreset.appearance.paper,
      canvasColor: COLOR_PALETTE.white,
      fontFamily: DEFAULT_FONT_FAMILY,
      fontSize: DEFAULT_FONT_SIZE,
      opacity: DEFAULT_ELEMENT_PROPS.opacity,
    };
    return {
      name: name + " " + mode,
      id: (name + "-" + mode).toLowerCase(),
      style,
    };
  }),
);
export const defaultPreset = presets.find((p) => p.id === "artist-light")!;

export function isStyle(value: unknown): value is DiagramStyle {
  if (!value || typeof value !== "object") return false;
  const s = value as DiagramStyle;
  return (
    (s.visual === undefined ||
      (typeof s.visual === "string" && Object.hasOwn(looks, s.visual))) &&
    [s.roleFills, s.roleEdges].every(
      (map, i) =>
        map === undefined ||
        (!!map &&
          typeof map === "object" &&
          !Array.isArray(map) &&
          Object.entries(map).every(
            ([role, v]) =>
              roles.includes(role as Role) &&
              (i ? edges : fills).some((x) => x === v),
          )),
    ) &&
    (s.routing === undefined ||
      s.routing === "auto" ||
      s.routing === "polyline") &&
    (s.paperInk === undefined || typeof s.paperInk === "boolean") &&
    (s.semantic === undefined || typeof s.semantic === "boolean") &&
    (s.hierarchy === undefined || typeof s.hierarchy === "boolean") &&
    (s.darkRolePalette === undefined || validPalette(s.darkRolePalette)) &&
    (s.rolePalette === undefined || validPalette(s.rolePalette)) &&
    (s.spacing === undefined ||
      ["compact", "normal", "wide"].includes(s.spacing)) &&
    (s.padding === undefined ||
      (Number.isInteger(s.padding) && s.padding >= 0 && s.padding <= 128)) &&
    Object.values(drawings).includes(s.roughness) &&
    Object.values(themes).includes(s.theme) &&
    fills.includes(s.fillStyle) &&
    widths.includes(s.strokeWidth) &&
    strokes.includes(s.strokeStyle) &&
    edges.includes(s.edges) &&
    [s.strokeColor, s.backgroundColor, s.canvasColor].every((c) =>
      palette.includes(c),
    ) &&
    s.strokeColor !== "transparent" &&
    s.canvasColor !== "transparent" &&
    Object.values(fonts).includes(s.fontFamily) &&
    sizes.includes(s.fontSize) &&
    Number.isInteger(s.opacity) &&
    s.opacity >= 0 &&
    s.opacity <= 100
  );
}
export function displayColor(style: DiagramStyle, color: string) {
  return style.theme === THEME.DARK && color !== "transparent"
    ? applyDarkModeFilter(color)
    : color;
}
export function roleColoring(
  style: DiagramStyle,
  enabled: boolean,
): DiagramStyle {
  if (!enabled) return { ...style, semantic: false };
  // Uniform schemes also set neutral ink and canvas. Start role mode with
  // neutral defaults, retaining the selected role palette and shape controls.
  return {
    ...style,
    semantic: true,
    strokeColor: defaultPreset.style.strokeColor,
    backgroundColor: defaultPreset.style.backgroundColor,
    canvasColor: defaultPreset.style.canvasColor,
  };
}
export function renderConfig(
  style: DiagramStyle,
  scale: number,
  transparent: boolean,
): RenderConfig {
  const config: RenderConfig = structuredClone(excalidrawPreset);
  // Role pairs already contain final display colors. Convert neutral surfaces
  // once here so both export formats can paint the same scene without a filter.
  const color = (value: string) =>
    style.semantic && !style.paperInk ? displayColor(style, value) : value;
  if (style.paperInk)
    config.appearance.surfaceInk = displayColor(style, style.strokeColor);
  config.style = { ...style, backgroundColor: color(style.backgroundColor) };
  config.appearance.paper = color(config.appearance.paper);
  config.appearance.activation = color(config.appearance.activation);
  if (style.hierarchy)
    config.layout.scale *= Math.max(1, style.fontSize / DEFAULT_FONT_SIZE);
  if (style.padding !== undefined) config.export.padding = style.padding;
  Object.assign(config.appearance, {
    roughness: style.roughness,
    stroke: style.strokeWidth,
    ink: color(style.strokeColor),
    fontSize: style.fontSize,
    captionSize:
      (config.appearance.captionSize * style.fontSize) / DEFAULT_FONT_SIZE,
    markerRoughness:
      style.roughness === 0 ? 0 : config.appearance.markerRoughness,
  });
  config.export = {
    ...config.export,
    pngScale: scale,
    background: transparent ? false : color(style.canvasColor),
  };
  return config;
}
