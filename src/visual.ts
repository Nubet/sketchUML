import {
  roles,
  roleDefaults,
  type Role,
  type RolePalette,
} from "./semantic.ts";
import type { DiagramStyle } from "./styles.ts";

export const looks = {
  classic: ["solid", "sharp"],
  soft: ["solid", "round"],
  outline: ["solid", "sharp"],
  hatch: ["hachure", "sharp"],
  crosshatch: ["cross-hatch", "round"],
  zigzag: ["zigzag", "round"],
  mixed: ["solid", "round"],
  bold: ["solid", "round"],
} as const;
export type Look = keyof typeof looks;
export function visualStyle(visual: Look) {
  const [fillStyle, edges] = looks[visual];
  return {
    visual,
    fillStyle,
    edges,
    roleFills: undefined,
    roleEdges: undefined,
  };
}
const accents = {
  pastel: ["648ac7", "986db8", "438e79", "c17d47", "888398", "ca586c"],
  ocean: ["008aa3", "2959ad", "00786c", "7755ac", "63798a", "c73b59"],
  forest: ["798427", "206553", "41854a", "ad6924", "68746a", "b6342f"],
  sunset: ["a54a8a", "c04b32", "794fb0", "b77009", "866978", "ac1842"],
  earth: ["83713e", "924e33", "476755", "99671b", "746864", "a52f36"],
  monochrome: ["555555", "242424", "454545", "686868", "888888", "111111"],
};
export const schemes = ["classic", ...Object.keys(accents)];
export function blend(a: string, b: string, t: number) {
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - t) +
            parseInt(b.slice(i, i + 2), 16) * t,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
export function schemeColors(name: string, theme: string): RolePalette {
  if (name === "classic") return { ...roleDefaults(theme) };
  const dark = theme === "dark";
  return Object.fromEntries(
    roles.map((r, i) => {
      const hue = "#" + accents[name as keyof typeof accents][i];
      return [
        r,
        [
          blend(
            dark ? "#141414" : "#ffffff",
            hue,
            name === "pastel" ? 0.16 : dark ? 0.35 : 0.23,
          ),
          blend(hue, dark ? "#ffffff" : "#000000", dark ? 0.51 : 0.08),
        ],
      ];
    }),
  );
}
export function texture(style: DiagramStyle, role?: Role) {
  const mixed = style.visual === "mixed";
  const fillStyle =
    (role && style.roleFills?.[role]) ||
    (mixed && role === "storage"
      ? "hachure"
      : mixed && role === "external"
        ? "cross-hatch"
        : style.fillStyle);
  const edges =
    (role && style.roleEdges?.[role]) ||
    (mixed && (role === "storage" || role === "external")
      ? "sharp"
      : style.edges);
  return { fillStyle, edges };
}
export function pigment(
  style: DiagramStyle,
  fill: string,
  stroke: string,
  role?: Role,
) {
  const { fillStyle } = texture(style, role);
  const paper =
    style.theme === "dark" && style.semantic ? "#191919" : "#ffffff";
  if (style.visual === "outline" && !(role && style.roleFills?.[role]))
    return "transparent";
  if (fill === "transparent") return fill;
  if (style.visual === "soft") return blend(fill, paper, 0.42);
  if (style.visual === "bold")
    return blend(
      fill,
      stroke,
      style.semantic && style.theme === "dark" ? 0.2 : 0.31,
    );
  return style.visual && fillStyle !== "solid"
    ? blend(fill, stroke, 0.27)
    : fill;
}
