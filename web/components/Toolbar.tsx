import {
  BookOpen,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  Image as ImageIcon,
  Moon,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { download } from "../lib/files";
import type { Example, Settings, RenderInput, Result } from "../lib/contract";

export function closeMenus() {
  document
    .querySelectorAll("details[open]")
    .forEach((el) => el.removeAttribute("open"));
}

type Props = {
  examples: Example[];
  defaults: Settings;
  settings: Settings;
  dark: boolean;
  toggleTheme: () => void;
  change: (patch: Partial<RenderInput>) => void;
  result?: Result;
  copy: () => void;
};
export default function Toolbar({
  examples,
  defaults,
  settings,
  dark,
  toggleTheme,
  change,
  result,
  copy,
}: Props) {
  return (
    <header>
      <strong>
        <svg
          width="30"
          height="30"
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path d="M3 10 16 3 29 10 16 17Z" fill="#e1dcff" />
          <path d="m3 16 13 7 13-7M3 22l13 7 13-7" />
        </svg>
        SketchUML
      </strong>
      <i />
      <details>
        <summary>
          <BookOpen />
          Examples
          <ChevronDown />
        </summary>
        <div className="menu">
          {examples.map((ex) => (
            <button
              key={ex.name}
              onClick={() => {
                change({ source: ex.source });
                closeMenus();
              }}
            >
              {ex.name}
            </button>
          ))}
        </div>
      </details>
      <div className="space" />
      <button title="Toggle theme" onClick={toggleTheme}>
        {dark ? <Sun /> : <Moon />}
      </button>
      <details>
        <summary title="Visual settings">
          <SlidersHorizontal />
          <span>Settings</span>
        </summary>
        <div className="menu right">
          <b>Sketch preset</b>
          <label>
            Roughness
            <select
              value={settings.roughness}
              onChange={(e) => change({ roughness: +e.target.value })}
            >
              {[0, 0.5, 1, 1.5, 2].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Stroke width
            <select
              value={settings.stroke}
              onChange={(e) => change({ stroke: +e.target.value })}
            >
              {[1, 2, 3].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <button onClick={() => change(defaults)}>Restore defaults</button>
        </div>
      </details>
      <i />
      <details>
        <summary className="primary">
          <Download />
          Export
          <ChevronDown />
        </summary>
        <div className="menu right">
          <label>
            Background
            <select
              value={settings.transparent ? "Transparent" : "White"}
              onChange={(e) =>
                change({ transparent: e.target.value === "Transparent" })
              }
            >
              <option>White</option>
              <option>Transparent</option>
            </select>
          </label>
          <label>
            PNG scale
            <select
              value={settings.scale}
              onChange={(e) =>
                change({ scale: Number(e.target.value) as Settings["scale"] })
              }
            >
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
          </label>
          <hr />
          {(["png", "svg"] as const).map((f) => (
            <button
              key={f}
              disabled={!result}
              onClick={() => {
                if (result) download(result, f);
                closeMenus();
              }}
            >
              {f === "png" ? <ImageIcon /> : <FileCode2 />}Download{" "}
              {f.toUpperCase()}
            </button>
          ))}
          <button disabled={!result} onClick={copy}>
            <Copy />
            Copy PNG
          </button>
        </div>
      </details>
    </header>
  );
}
