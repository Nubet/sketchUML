import { displayColor } from "../../src/styles";
import { Check } from "lucide-react";
import { palettes, paletteFor } from "../../src/palettes";
import type { DiagramStyle } from "../../src/styles";

type Colors = (typeof palettes)[number]["colors"];
export default function PalettePicker({
  style,
  select,
}: {
  style: DiagramStyle;
  select: (colors: Colors) => void;
}) {
  const current = style.semantic ? undefined : paletteFor(style);
  function preview(color: string) {
    return displayColor(style, color);
  }
  return (
    <div className="palette-picker" role="group" aria-label="Color palette">
      <h3>
        Color palette · {style.semantic ? "Off" : (current?.name ?? "Custom")}
      </h3>
      {palettes.map(({ name, colors }) => (
        <button
          type="button"
          key={name}
          aria-pressed={name === current?.name}
          onClick={() => select(colors)}
        >
          <span
            aria-hidden="true"
            className="ink-sample"
            style={{
              background: preview(colors.canvasColor),
              color: preview(colors.strokeColor),
            }}
          >
            <span style={{ background: preview(colors.backgroundColor) }}>
              Aa
            </span>
          </span>
          {name}
          {name === current?.name && <Check />}
        </button>
      ))}
    </div>
  );
}
