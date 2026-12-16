import {
  looks,
  visualStyle,
  schemes,
  schemeColors,
  texture,
  type Look,
} from "../../src/visual";
import { roles, roleDefaults } from "../../src/semantic";
import { paletteKey } from "../../src/semantic";
import PalettePicker from "./PalettePicker";
import RolePaletteEditor from "./RolePaletteEditor";
import {
  Check,
  ChevronDown,
  Palette,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";
import {
  displayColor,
  roleColoring,
  defaultPreset,
  presentationDefaults,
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
  const [role, setRole] = useState<(typeof roles)[number]>("service");
  const roleKey = paletteKey(style.theme);
  const visualPicker = (
    <div className="visual-picker">
      <h3>Visual style</h3>
      <div className="look-grid">
        {(Object.keys(looks) as Look[]).map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={
              (style.visual ??
                (style.fillStyle === "solid" && style.edges === "sharp"
                  ? "classic"
                  : "")) === name
            }
            onClick={() => update(visualStyle(name))}
          >
            <img alt="" src={"/looks/" + name + ".png"} />
            {name}
          </button>
        ))}
      </div>
      {style.semantic && (
        <>
          <h3>Role palette</h3>
          <div className="look-grid">
            {schemes.map((name) => {
              const pairs = schemeColors(name, style.theme);
              const selected = roles.every(
                (r) =>
                  String(
                    style[roleKey]?.[r] ?? roleDefaults(style.theme)[r],
                  ) === String(pairs[r]),
              );
              return (
                <button
                  type="button"
                  key={name}
                  aria-pressed={selected}
                  onClick={() =>
                    update({ [roleKey]: schemeColors(name, style.theme) })
                  }
                >
                  <span className="role-strip">
                    {roles.map((r) => (
                      <i
                        key={r}
                        style={{
                          background: pairs[r]![0],
                          borderColor: pairs[r]![1],
                        }}
                      />
                    ))}
                  </span>
                  {name}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
  const active = presets.find((p) => p.id === presetId) ?? defaultPreset;
  const initial: DiagramStyle = { ...active.style, ...presentationDefaults };
  const custom = (Object.keys(style) as (keyof DiagramStyle)[]).some(
    (k) => style[k] !== initial[k],
  );
  const [section, setSection] = useState("Colors");
  const [expanded, setExpanded] = useState<Color>();
  function update(patch: Partial<DiagramStyle>) {
    const next = { ...style, ...patch };
    const preset = presets.find(
      (p) =>
        p.style.roughness === next.roughness && p.style.theme === next.theme,
    );
    change({
      style: next,
      presetId: preset?.id ?? presetId,
      ...(patch.canvasColor ? { transparent: false } : {}),
    });
  }
  function apply(p: typeof defaultPreset, reset = false) {
    change({
      presetId: p.id,
      style: reset
        ? initial
        : { ...style, roughness: p.style.roughness, theme: p.style.theme },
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
          {visualPicker}
          <button
            aria-pressed={!!style.semantic}
            onClick={() => update(roleColoring(style, !style.semantic))}
          >
            {style.semantic
              ? "Switch to uniform colors"
              : "Switch to role colors"}
          </button>
          {!style.semantic && (
            <PalettePicker
              style={style}
              select={(colors) => {
                change({ style: { ...style, ...colors, semantic: false } });
                close();
              }}
            />
          )}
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
            <button
              disabled={!custom}
              onClick={() => apply(active, true)}
              title="Reset all sections to the selected preset"
            >
              <RotateCcw />
              Reset all
            </button>
          </div>
          <div
            className="style-sections"
            role="group"
            aria-label="Settings section"
          >
            {["Colors", "Drawing", "Text", "Layout"].map((name) => (
              <button
                key={name}
                aria-pressed={section === name}
                onClick={() => {
                  setSection(name);
                  setExpanded(undefined);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          {section === "Colors" && (
            <>
              <Choice
                label="Diagram theme"
                options={themes}
                value={style.theme}
                select={(theme) => update({ theme })}
              />
              <label>
                Color by UML role
                <input
                  type="checkbox"
                  checked={!!style.semantic}
                  onChange={(e) =>
                    update(roleColoring(style, e.target.checked))
                  }
                />
              </label>
              {style.semantic && (
                <RolePaletteEditor
                  theme={style.theme}
                  value={style[roleKey]}
                  onChange={(rolePalette) => update({ [roleKey]: rolePalette })}
                />
              )}
              {!style.semantic && (
                <PalettePicker
                  style={style}
                  select={(colors) => {
                    change({ style: { ...style, ...colors, semantic: false } });
                    setExpanded(undefined);
                  }}
                />
              )}
              {(Object.keys(colors) as Color[])
                .filter((key) => !style.semantic || key !== "backgroundColor")
                .map((key) => (
                  <div key={key}>
                    <button
                      className="color-row"
                      aria-expanded={expanded === key}
                      onClick={() =>
                        setExpanded(expanded === key ? undefined : key)
                      }
                    >
                      {style.semantic && key === "strokeColor"
                        ? "Text & lines"
                        : colors[key]}
                      <span className="space" />
                      <small>{displayColor(style, style[key])}</small>
                      <span
                        className="swatch"
                        style={{
                          backgroundColor: displayColor(style, style[key]),
                        }}
                      />
                      <ChevronDown />
                    </button>
                    {expanded === key && (
                      <div className="swatches">
                        {palette
                          .filter(
                            (c) =>
                              c !== "transparent" || key === "backgroundColor",
                          )
                          .map((c) => (
                            <button
                              key={c}
                              title={displayColor(style, c)}
                              aria-label={displayColor(style, c)}
                              aria-pressed={style[key] === c}
                              style={{
                                backgroundColor: displayColor(style, c),
                              }}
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
              {style.semantic && (
                <p>
                  Light and dark role colors are saved separately. Turn off role
                  colors to use a uniform palette.
                </p>
              )}
            </>
          )}
          {section === "Drawing" && (
            <>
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
              {visualPicker}
              <h3>Lines & shapes</h3>
              <Choice
                label="Fill style"
                options={choices(fills)}
                value={style.fillStyle}
                select={(fillStyle) =>
                  update({ fillStyle, visual: undefined, roleFills: undefined })
                }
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
                select={(edges) =>
                  update({
                    edges,
                    roleEdges: Object.fromEntries(roles.map((r) => [r, edges])),
                  })
                }
              />
              {style.semantic && (
                <>
                  <h3>Shape by role</h3>
                  <Choice
                    label="Role"
                    options={choices(roles)}
                    value={role}
                    select={setRole}
                  />
                  <Choice
                    label="Role fill"
                    options={choices(fills)}
                    value={texture(style, role).fillStyle}
                    select={(v) =>
                      update({ roleFills: { ...style.roleFills, [role]: v } })
                    }
                  />
                  <Choice
                    label="Role corners"
                    options={choices(edges)}
                    value={texture(style, role).edges}
                    select={(v) =>
                      update({ roleEdges: { ...style.roleEdges, [role]: v } })
                    }
                  />
                  <button
                    onClick={() =>
                      update({ roleFills: undefined, roleEdges: undefined })
                    }
                  >
                    Reset role shapes
                  </button>
                </>
              )}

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
            </>
          )}
          {section === "Text" && (
            <>
              <h3>Typography</h3>
              <label>
                Text hierarchy
                <input
                  type="checkbox"
                  checked={!!style.hierarchy}
                  onChange={(e) => update({ hierarchy: e.target.checked })}
                />
              </label>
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
              {style.hierarchy && (
                <p>
                  Group titles are 125% of the base size, members 90% and arrow
                  labels 85%. Labels stay at least 14 px.
                </p>
              )}
            </>
          )}
          {section === "Layout" && (
            <>
              <h3>Layout</h3>
              <Choice
                label="Spacing"
                options={{ Compact: "compact", Normal: "normal", Wide: "wide" }}
                value={style.spacing ?? "normal"}
                select={(spacing: NonNullable<DiagramStyle["spacing"]>) =>
                  update({ spacing })
                }
              />
              <Choice
                label="Routing"
                options={{ Automatic: "auto", Polyline: "polyline" }}
                value={style.routing ?? "auto"}
                select={(routing: NonNullable<DiagramStyle["routing"]>) =>
                  update({ routing })
                }
              />
              <label>
                Outer margin
                <input
                  type="range"
                  min="0"
                  max="128"
                  value={style.padding ?? presentationDefaults.padding}
                  onChange={(e) => update({ padding: e.target.valueAsNumber })}
                />
                {style.padding ?? presentationDefaults.padding}px
              </label>
              <p>
                Automatic routing keeps curves clear of labels where possible.
                Polyline requests straight segments for graph diagrams.
              </p>
            </>
          )}
        </div>
      </details>
    </>
  );
}
