import { applyDarkModeFilter } from "@excalidraw/common";
import { roles, roleColors } from "../../src/semantic";
import { Check } from "lucide-react";
import { palettes, paletteFor } from "../../src/palettes";
import type { DiagramStyle } from "../../src/styles";

type Colors = (typeof palettes)[number]["colors"];
export default function PalettePicker({
  style,
  enableRoles,
  select,
}: {
  style: DiagramStyle;
  enableRoles?: () => void;
  select: (colors: Colors) => void;
}) {
  const current = style.semantic ? undefined : paletteFor(style);
  function preview(color: string) {
    return style.theme === "dark" ? applyDarkModeFilter(color) : color;
  }
  return (
    <div className="palette-picker" role="group" aria-label="Color palette">
      <h3>
        Color palette ·{" "}
        {style.semantic ? "UML roles" : (current?.name ?? "Custom")}
      </h3>
      {enableRoles && (
        <button
          className="role-preset"
          aria-pressed={!!style.semantic}
          onClick={enableRoles}
        >
          <span aria-hidden="true">
            {roles.map((role) => {
              const [fill, stroke] =
                style.rolePalette?.[role] ?? roleColors[role];
              return (
                <i
                  key={role}
                  style={{
                    background: preview(fill),
                    borderColor: preview(stroke),
                  }}
                />
              );
            })}
          </span>
          UML roles{style.semantic && <Check />}
        </button>
      )}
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
