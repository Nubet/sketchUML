import {
  Undo2,
  RotateCcw,
  Minus,
  Plus,
  Check,
  ChevronDown,
} from "lucide-react";
import { useState, useRef } from "react";
import type { TextLabel } from "../lib/contract";
import {
  validateOverrides,
  type ElementOverrides,
  type TextOverride,
} from "../../src/elements/overrides";
export default function TextInspector({
  labels,
  warnings,
  selected,
  select,
  overrides,
  change,
  disabled,
  pending,
}: {
  labels: TextLabel[];
  warnings: string[];
  selected: string;
  select: (id: string) => void;
  overrides?: ElementOverrides;
  change: (value: ElementOverrides) => void;
  disabled: boolean;
  pending: boolean;
}) {
  const history = useRef<ElementOverrides[]>([]);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const label = labels.find((l) => l.id === selected);
  const count = Object.keys(overrides?.elements ?? {}).length;
  const size = label?.fontSize ?? 20;
  function apply(next: ElementOverrides) {
    try {
      validateOverrides(next);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid edits");
      return;
    }
    if (history.current.length >= 50) history.current.shift();
    history.current.push(overrides ?? { version: 1, elements: {} });
    change(next);
  }
  function update(patch: TextOverride) {
    if (
      !label ||
      (patch.color === label.color && patch.fontSize === undefined) ||
      (patch.fontSize === label.fontSize && patch.color === undefined)
    )
      return;
    apply({
      version: 1,
      elements: {
        ...overrides?.elements,
        [label.id]: { ...overrides?.elements[label.id], ...patch },
      },
    });
  }
  return (
    <aside
      className="text-inspector"
      aria-label="Text appearance"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="inspector-heading">
        <b>Text style</b>
        <span>
          {count
            ? count + " edited"
            : label
              ? "Original style"
              : "Select a label"}
        </span>
        <button
          aria-label="Undo edit"
          title="Undo edit"
          disabled={pending || !history.current.length}
          onClick={() => {
            const last = history.current.pop();
            if (last) change(last);
          }}
        >
          <Undo2 />
        </button>
        <button
          aria-label="Reset this label"
          title="Reset this label"
          disabled={pending || !label || !overrides?.elements[label.id]}
          onClick={() => {
            if (!label) return;
            const elements = { ...overrides?.elements };
            delete elements[label.id];
            apply({ version: 1, elements });
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <select
        aria-label="Selected text"
        value={label?.id ?? ""}
        onChange={(e) => select(e.target.value)}
      >
        <option value="">Click a label or choose here</option>
        {labels.map((l, i) => (
          <option key={l.id} value={l.id}>
            {i + 1}. {l.text}
            {overrides?.elements[l.id] ? " •" : ""}
          </option>
        ))}
      </select>
      {label && (
        <fieldset disabled={disabled}>
          <div className="size-line">
            <b>Size</b>
            <div className="size-stepper">
              <button
                aria-label="Decrease font size"
                disabled={size <= 8}
                onClick={() =>
                  update({ fontSize: Math.max(8, Math.ceil(size) - 1) })
                }
              >
                <Minus />
              </button>
              <input
                key={label.id + label.fontSize}
                aria-label="Font size"
                type="number"
                min="8"
                max="96"
                defaultValue={label.fontSize}
                onBlur={(e) => {
                  const value = Number(e.target.value);
                  if (
                    Number.isInteger(value) &&
                    value >= 8 &&
                    value <= 96 &&
                    value !== label.fontSize
                  )
                    update({ fontSize: value });
                  else e.target.value = String(label.fontSize);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
              />

              <span>px</span>
              <button
                aria-label="Increase font size"
                disabled={size >= 96}
                onClick={() =>
                  update({ fontSize: Math.min(96, Math.floor(size) + 1) })
                }
              >
                <Plus />
              </button>
            </div>
          </div>
          <div className="color-line">
            <b>Color</b>
            <input
              type="color"
              aria-label="Text color"
              value={label.color}
              onChange={(e) => update({ color: e.target.value })}
            />
            <input
              key={label.id + label.color}
              aria-label="Hex color"
              className="hex-input"
              defaultValue={label.color}
              maxLength={7}
              onBlur={(e) => {
                const color = "#" + e.target.value.trim().replace(/^#/, "");
                if (/^#[0-9a-f]{6}$/i.test(color))
                  update({ color: color.toLowerCase() });
                else e.target.value = label.color;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
          </div>
          <div className="ink-options">
            {[
              "#1e1e1e",
              "#6741d9",
              "#1971c2",
              "#087f5b",
              "#e67700",
              "#e03131",
              "#ffffff",
            ].map((color) => (
              <button
                key={color}
                title={color}
                aria-label={"Use " + color}
                aria-pressed={label.color.toLowerCase() === color}
                style={{
                  background: color,
                  color: color === "#ffffff" ? "#222" : "white",
                }}
                onClick={() => update({ color })}
              >
                {label.color.toLowerCase() === color && <Check />}
              </button>
            ))}
          </div>
          {size > label.baseFontSize && (
            <small>Check that the larger label fits its shape.</small>
          )}
        </fieldset>
      )}
      <details>
        <summary>
          Manage edits <ChevronDown />
        </summary>
        <div className="edit-files">
          {" "}
          <button
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob(
                  [
                    JSON.stringify(
                      overrides ?? { version: 1, elements: {} },
                      null,
                      2,
                    ),
                  ],
                  { type: "application/json" },
                ),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = "text-edits.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Save edits
          </button>
          <button disabled={pending} onClick={() => file.current?.click()}>
            Load edits
          </button>
          <input
            hidden
            ref={file}
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                if (f.size > 200000) throw Error("Edits file is too large");
                const value = JSON.parse(await f.text());
                validateOverrides(value);
                apply(value);
                setError("");
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : "Invalid edits file",
                );
              }
            }}
          />
          <button
            disabled={pending || !count}
            onClick={() => apply({ version: 1, elements: {} })}
          >
            Reset all text
          </button>
        </div>
      </details>
      {warnings.length > 0 && (
        <p role="status">
          {warnings.length} saved edit(s) no longer match this diagram. Load a
          matching source or reset all text.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </aside>
  );
}
