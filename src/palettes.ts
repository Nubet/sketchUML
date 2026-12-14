import { COLOR_PALETTE as color } from "@excalidraw/common";
import { defaultPreset, type DiagramStyle } from "./styles.ts";

type Colors = Pick<
  DiagramStyle,
  "strokeColor" | "backgroundColor" | "canvasColor"
>;
function scheme(
  name: string,
  strokeColor: string,
  backgroundColor: string,
  canvasColor: string,
) {
  return { name, colors: { strokeColor, backgroundColor, canvasColor } };
}
const original = defaultPreset.style;
export const palettes = [
  scheme(
    "Classic",
    original.strokeColor,
    original.backgroundColor,
    original.canvasColor,
  ),
  scheme("Pastel", color.violet[4], color.grape[0], color.pink[0]),
  scheme("Ocean", color.gray[4], color.blue[1], color.blue[0]),
  scheme("Mint", color.gray[4], color.teal[1], color.teal[0]),
  scheme("Honey", color.black, color.yellow[1], color.orange[0]),
  scheme("Berry", color.pink[4], color.red[0], color.white),
];

export function paletteFor(style: Colors) {
  return palettes.find(
    ({ colors }) =>
      colors.strokeColor === style.strokeColor &&
      colors.backgroundColor === style.backgroundColor &&
      colors.canvasColor === style.canvasColor,
  );
}
