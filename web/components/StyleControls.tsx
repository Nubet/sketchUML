import PalettePicker from "./PalettePicker";
import { paletteFor } from "../../src/palettes";
import {
  Check,
  ChevronDown,
  Palette,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";
import {
  defaultPreset,
  presets,
  drawings,
  themes,
  fonts,
  fills,
  strokes,
  edges,
  widths,
  sizes,
  palette,
  type DiagramStyle,
} from "../../src/styles";
import type { Settings } from "../lib/contract";
import "./styles.css";

function Choice<T extends string | number>({
  label,
  value,
  options,
  select,
}: {
  label: string;
  value: T;
  options: Record<string, T>;
  select: (value: T) => void;
}) {
  return (
    <label>
      {label}
      <select
        value={value}
        onChange={(event) => {
          const selected = Object.values(options).find(
            (v) => String(v) === event.target.value,
          );
          if (selected !== undefined) select(selected);
        }}
      >
        {Object.entries(options).map(([name, v]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
function choices<T extends string | number>(
  values: readonly T[],
): Record<string, T> {
  return Object.fromEntries(
    values.map((v) => [String(v).replace(/^./, (c) => c.toUpperCase()), v]),
  );
}
const colors = {
  strokeColor: "Stroke color",
  backgroundColor: "Background color",
  canvasColor: "Canvas color",
};
type Color = keyof typeof colors;

export default function StyleControls({
  settings,
  change,
  close,
}: {
  settings: Settings;
  change: (patch: Partial<Settings>) => void;
  close: () => void;
}) {
  const { style, presetId } = settings;
  const active = presets.find((p) => p.id === presetId) ?? defaultPreset;
  const custom = (Object.keys(active.style) as (keyof DiagramStyle)[]).some(
    (k) => style[k] !== active.style[k],
  );
  const [expanded, setExpanded] = useState<Color>();
  function update(patch: Partial<DiagramStyle>) {
    change({
      style: { ...style, ...patch },
      ...(patch.canvasColor ? { transparent: false } : {}),
    });
  }
  function apply(p: typeof defaultPreset, reset = false) {
    change({
      presetId: p.id,
      style: reset ? p.style : { ...p.style, ...paletteFor(style)?.colors },
    });
    setExpanded(undefined);
  }
  return (
    <>
      <details name="tools" className="presets">
        <summary
          title="Diagram preset"
          aria-label={
            "Diagram preset, " + active.name + (custom ? ", modified" : "")
          }
        >
          <Palette />
          <span>
            {active.name}
            {custom && <em title="Modified" />}
          </span>
          <ChevronDown />
        </summary>
        <div className="menu right preset-grid">
          {(["light", "dark"] as const).map((theme) => (
            <div className="preset-row" key={theme}>
              <h3>{theme}</h3>
              {presets
                .filter((p) => p.style.theme === theme)
                .map((p) => (
                  <button
                    key={p.id}
                    aria-label={p.name}
                    aria-pressed={p.id === active.id}
                    onClick={() => {
                      apply(p);
                      close();
                    }}
                  >
                    <img src={"/presets/" + p.id + ".png"} alt="" />
                    <span>
                      {p.name.split(" ")[0]}
                      {p.id === active.id && <Check />}
                    </span>
                  </button>
                ))}
            </div>
          ))}
          <PalettePicker
            style={style}
            select={(colors) => {
              change({ style: { ...style, ...colors } });
              close();
            }}
          />
        </div>
      </details>
      <details
        name="tools"
        onToggle={(e) => {
          if (!e.currentTarget.open) setExpanded(undefined);
        }}
      >
        <summary title="Advanced Settings" aria-label="Advanced Settings">
          <SlidersHorizontal />
        </summary>
        <div className="menu right advanced">
          <div className="panel-title">
            <b>Advanced Settings</b>
            <button disabled={!custom} onClick={() => apply(active, true)}>
              <RotateCcw />
              Reset to preset
            </button>
          </div>
          <h3>Diagram</h3>
          <Choice
            label="Drawing style"
            options={drawings}
            value={style.roughness}
            select={(roughness) => update({ roughness })}
          />
          <Choice
            label="Theme"
            options={themes}
            value={style.theme}
            select={(theme) => update({ theme })}
          />
          <h3>Lines & shapes</h3>
          <Choice
            label="Fill style"
            options={choices(fills)}
            value={style.fillStyle}
            select={(fillStyle) => update({ fillStyle })}
          />
          <Choice
            label="Stroke width"
            options={choices(widths)}
            value={style.strokeWidth}
            select={(strokeWidth) => update({ strokeWidth })}
          />
          <Choice
            label="Stroke style"
            options={choices(strokes)}
            value={style.strokeStyle}
            select={(strokeStyle) => update({ strokeStyle })}
          />
          <Choice
            label="Edges"
            options={choices(edges)}
            value={style.edges}
            select={(edges) => update({ edges })}
          />
          <PalettePicker
            style={style}
            select={(colors) => {
              change({ style: { ...style, ...colors } });
              setExpanded(undefined);
            }}
          />
          {(Object.keys(colors) as Color[]).map((key) => (
            <div key={key}>
              <button
                className="color-row"
                aria-expanded={expanded === key}
                onClick={() => setExpanded(expanded === key ? undefined : key)}
              >
                {colors[key]}
                <span className="space" />
                <small>{style[key]}</small>
                <span
                  className="swatch"
                  style={{ backgroundColor: style[key] }}
                />
                <ChevronDown />
              </button>
              {expanded === key && (
                <div className="swatches">
                  {palette
                    .filter(
                      (c) => c !== "transparent" || key === "backgroundColor",
                    )
                    .map((c) => (
                      <button
                        key={c}
                        title={c}
                        aria-label={c}
                        aria-pressed={style[key] === c}
                        style={{ backgroundColor: c }}
                        onClick={() => {
                          update({ [key]: c });
                          setExpanded(undefined);
                        }}
                      />
                    ))}
                </div>
              )}
            </div>
          ))}
          <h3>Typography</h3>
          <Choice
            label="Font family"
            options={fonts}
            value={style.fontFamily}
            select={(fontFamily) => update({ fontFamily })}
          />
          <Choice
            label="Font size"
            options={choices(sizes)}
            value={style.fontSize}
            select={(fontSize) => update({ fontSize })}
          />
          <hr />
          <label>
            Opacity
            <input
              type="range"
              min="0"
              max="100"
              value={style.opacity}
              onChange={(e) => update({ opacity: e.target.valueAsNumber })}
            />
            {style.opacity}%
          </label>
          <p>
            Colors use the light palette. Dark mode converts them on export. UML
            symbols and relationship patterns are preserved.
          </p>
        </div>
      </details>
    </>
  );
}
