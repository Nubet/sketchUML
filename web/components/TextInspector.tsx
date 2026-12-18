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
}: {
  labels: TextLabel[];
  warnings: string[];
  selected: string;
  select: (id: string) => void;
  overrides?: ElementOverrides;
  change: (value: ElementOverrides) => void;
  disabled: boolean;
}) {
  const history = useRef<ElementOverrides[]>([]);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const label = labels.find((l) => l.id === selected);
  const count = Object.keys(overrides?.elements ?? {}).length;
  function apply(next: ElementOverrides) {
    history.current.push(overrides ?? { version: 1, elements: {} });
    change(next);
  }
  function update(patch: TextOverride) {
    if (!label) return;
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
        <b>Text appearance</b>
        <span>{count} edited</span>
      </div>
      <p>Click a label in the diagram or choose one below.</p>
      <label>
        Selected text
        <select
          value={label?.id ?? ""}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">Choose a label</option>
          {labels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.text}
            </option>
          ))}
        </select>
      </label>
      {label && (
        <fieldset disabled={disabled}>
          <label>
            Text color
            <input
              aria-label="Text color"
              type="color"
              value={label.color}
              onChange={(e) => update({ color: e.target.value })}
            />
            <code>{label.color}</code>
          </label>
          <label>
            Font size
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
            px
          </label>
          <small>
            Larger text may need more space. Check nearby shapes and arrows
            before exporting.
          </small>
          <button
            disabled={!overrides?.elements[label.id]}
            onClick={() => {
              const elements = { ...overrides?.elements };
              delete elements[label.id];
              apply({ version: 1, elements });
            }}
          >
            Reset this label
          </button>
        </fieldset>
      )}
      <div className="inspector-actions">
        <button
          disabled={disabled || !history.current.length}
          onClick={() => {
            const last = history.current.pop();
            if (last) change(last);
          }}
        >
          Undo edit
        </button>
        <button
          disabled={disabled || !count}
          onClick={() => apply({ version: 1, elements: {} })}
        >
          Reset all text
        </button>
      </div>
      <details>
        <summary>Save or load text edits</summary>
        <p>
          Use the same JSON file with CLI --overrides. Keep the diagram source
          with it.
        </p>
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
        <button disabled={disabled} onClick={() => file.current?.click()}>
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
      </details>
      {warnings.length > 0 && (
        <p role="status">
          {warnings.length} saved edit(s) no longer match this diagram. Load a
          matching source or reset unused edits.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </aside>
  );
}
