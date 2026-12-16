import Shortcuts from "./Shortcuts";
import {
  BookOpen,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  Image as ImageIcon,
  Moon,
  Sun,
} from "lucide-react";
import StyleControls from "./StyleControls";
import { download } from "../lib/files";
import type { Example, Settings, RenderInput, Result } from "../lib/contract";

export function closeMenus() {
  document
    .querySelectorAll("details[open]")
    .forEach((el) => el.removeAttribute("open"));
}

type Props = {
  examples: Example[];
  settings: Settings;
  dark: boolean;
  toggleTheme: () => void;
  change: (patch: Partial<RenderInput>) => void;
  result?: Result;
  copy: () => void;
  exportError: (message: string) => void;
};
export default function Toolbar({
  examples,
  settings,
  dark,
  toggleTheme,
  change,
  result,
  copy,
  exportError,
}: Props) {
  return (
    <header>
      <a
        href="/docs"
        style={{ color: "inherit", fontSize: 13, textDecoration: "none" }}
      >
        Docs
      </a>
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
      <details name="tools" className="examples">
        <summary title="Examples" aria-label="Examples">
          <BookOpen />
          <span>Examples</span>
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
      <Shortcuts />
      <button title="Toggle theme" onClick={toggleTheme}>
        {dark ? <Sun /> : <Moon />}
      </button>
      <StyleControls settings={settings} change={change} close={closeMenus} />
      <i />
      <details name="tools">
        <summary className="primary" aria-label="Export">
          <Download />
          Export
          <ChevronDown />
        </summary>
        <div className="menu right">
          <label>
            Background
            <select
              value={settings.transparent ? "Transparent" : "Canvas"}
              onChange={(e) =>
                change({ transparent: e.target.value === "Transparent" })
              }
            >
              <option>Canvas</option>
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
          {(["png", "svg", "excalidraw"] as const).map((f) => (
            <button
              key={f}
              disabled={!result}
              onClick={async () => {
                closeMenus();
                try {
                  if (result) await download(result, f);
                } catch (error) {
                  exportError(
                    error instanceof Error
                      ? error.message
                      : "Unable to export diagram",
                  );
                }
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
