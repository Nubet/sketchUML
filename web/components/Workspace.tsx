"use client";
import { validateOverrides } from "../../src/elements/overrides";
import { useEffect, useRef, useState } from "react";
import {
  CodeXml,
  Copy,
  FileUp,
  Image as ImageIcon,
  LoaderCircle,
  Play,
  Check,
  GripVertical,
  CircleAlert,
} from "lucide-react";
import {
  maxBytes,
  type Example,
  type RenderInput,
  type Settings,
} from "../lib/contract";
import { visualStyle } from "../../src/visual";
import { fonts, isStyle, presets } from "../../src/styles";
import Toolbar, { closeMenus } from "./Toolbar";
import { pngBlob } from "../lib/files";
import { useRender } from "../lib/useRender";
import { useLayout } from "../lib/useLayout";
import Source from "./Source";
import Preview from "./Preview";

const starter = `@startuml
hide footbox

actor User
participant "Web App" as App
participant "Auth API" as API
database Database as DB

User -> App : Sign in
App -> API : POST /login
activate API

API -> DB : Find user
DB --> API : User record
API -> API : Verify password

API --> App : Access token
deactivate API
App --> User : Show dashboard

@enduml`;
export default function Workspace({
  examples,
  defaults,
}: {
  examples: Example[];
  defaults: Settings;
}) {
  const [input, setInput] = useState<RenderInput | null>(null);
  const [dark, setDark] = useState(false);
  const [cursor, setCursor] = useState("Ln 1, Col 1");
  const { split, minSplit, maxSplit, resize, pane, show } = useLayout();
  const [documentKey, newDocument] = useState(0);
  const jump = useRef<(() => void) | null>(null);
  const [notice, setNotice] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const { last, failure, pending, render } = useRender(input);
  const example = useRef(false);
  useEffect(() => {
    if (location.hash.startsWith("#example=")) {
      try {
        const params = new URLSearchParams(location.hash.slice(1));
        const source = params.get("example") ?? "";
        if (new TextEncoder().encode(source).length <= maxBytes) {
          example.current = true;
          const style =
            params.get("look") === "architecture"
              ? {
                  ...defaults.style,
                  ...visualStyle("crosshatch"),
                  fontFamily: fonts["Comic Shanns"],
                }
              : defaults.style;
          setInput({ ...defaults, style, source });
          return;
        }
      } catch {
        /* Ignore malformed links. */
      }
    }
    try {
      let settings = defaults;
      try {
        const saved = JSON.parse(
          localStorage.getItem("diagramSettings") ?? "null",
        );
        if (
          saved &&
          isStyle(saved.style) &&
          presets.some((p) => p.id === saved.presetId) &&
          [1, 2, 3].includes(saved.scale) &&
          typeof saved.transparent === "boolean"
        ) {
          if (saved.overrides) validateOverrides(saved.overrides);
          settings = { ...saved, style: { ...defaults.style, ...saved.style } };
        }
      } catch {
        /* Ignore incomplete settings from an older client. */
      }
      setInput({
        ...settings,
        source: localStorage.getItem("source") ?? starter,
      });
      setDark(localStorage.getItem("theme") === "dark");
    } catch {
      setInput({ ...defaults, source: starter });
    }
  }, [defaults]);
  useEffect(() => {
    if (input && !example.current)
      try {
        const { source, ...settings } = input;
        localStorage.setItem("source", source);
        localStorage.setItem("diagramSettings", JSON.stringify(settings));
      } catch {
        setNotice("Unable to save locally");
      }
  }, [input]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 3200);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((!e.ctrlKey && !e.metaKey) || e.isComposing) return;
      if (e.key.toLowerCase() === "o") {
        e.preventDefault();
        file.current?.click();
      }
      if (e.key === "Enter") {
        e.stopPropagation();
        e.preventDefault();
        render();
      }
    }
    window.addEventListener("keydown", keys, true);
    return () => window.removeEventListener("keydown", keys, true);
  }, [render]);
  function toggleTheme() {
    setDark(!dark);
    try {
      localStorage.setItem("theme", dark ? "light" : "dark");
    } catch {
      setNotice("Unable to save theme");
    }
  }
  function change(patch: Partial<RenderInput>) {
    if (patch.source !== undefined) {
      newDocument((n) => n + 1);
      show("Code");
    }
    setInput((value) => value && { ...value, ...patch });
  }
  const ready = !!last && !pending && !failure && last.input === input;
  async function copy() {
    if (!ready) return;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": pngBlob(last.result) }),
      ]);
      setNotice("PNG copied");
    } catch {
      setNotice("Clipboard unavailable. Download PNG instead.");
    }
  }
  const settings = input ?? defaults;
  return (
    <main
      className={dark ? "dark" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape") closeMenus();
      }}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest("details[open]")) closeMenus();
      }}
    >
      {example.current && input && (
        <div className="example-note">
          Example · Changes stay in this tab. Export before closing.
        </div>
      )}
      <Toolbar
        examples={examples}
        settings={settings}
        dark={dark}
        toggleTheme={toggleTheme}
        change={change}
        result={ready ? last.result : undefined}
        copy={copy}
        exportError={setNotice}
      />
      <nav aria-label="Workspace">
        {(["Code", "Preview"] as const).map((name) => (
          <button
            key={name}
            aria-pressed={pane === name}
            onClick={() => show(name)}
          >
            {name === "Code" ? <CodeXml /> : <ImageIcon />}
            {name}
            {name === "Code" && failure && <CircleAlert className="error" />}
          </button>
        ))}
      </nav>
      <section
        data-pane={pane}
        style={{ "--split": split + "%" } as React.CSSProperties}
      >
        <article>
          <div className="bar">
            <CodeXml />
            <b>PlantUML</b>
            <div className="space" />
            <input
              hidden
              ref={file}
              type="file"
              accept=".puml"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (
                  f.size > maxBytes ||
                  !f.name.toLowerCase().endsWith(".puml")
                )
                  return setNotice("Choose a .puml file up to 32 KiB");
                change({ source: await f.text() });
              }}
            />
            <button
              title="Open .puml file (Ctrl+O)"
              onClick={() => file.current?.click()}
            >
              <FileUp />
              Open
            </button>
            <button
              className="run"
              title="Render (Ctrl+Enter)"
              onClick={render}
            >
              <Play fill="currentColor" />
              Render
            </button>
          </div>
          <div className="editor">
            {input && (
              <Source
                source={input.source}
                jump={jump}
                change={(source) =>
                  setInput((prev) =>
                    prev && prev.source !== source ? { ...prev, source } : prev,
                  )
                }
                dark={dark}
                failure={failure}
                cursor={setCursor}
              />
            )}
          </div>
          {failure && (
            <div role="alert">
              <CircleAlert />
              <div>
                <b>{failure.line ? "Syntax error" : "Render failed"}</b>
                <div>{failure.error}</div>
                {last && (
                  <small>Showing the last valid diagram. Export paused.</small>
                )}
              </div>
              {failure.line && (
                <button onClick={() => jump.current?.()}>
                  Go to line {failure.line}
                </button>
              )}
            </div>
          )}
          <footer>
            {cursor}
            <div className="space" />
            UTF-8
          </footer>
        </article>
        <div
          role="separator"
          aria-label="Resize panes"
          aria-valuenow={Math.round(split)}
          tabIndex={0}
          aria-valuemin={minSplit}
          aria-valuemax={maxSplit}
          aria-orientation="vertical"
          title="Drag or use arrow keys to resize. Double-click to reset."
          onDoubleClick={() => resize()}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              resize(split + (e.key === "ArrowLeft" ? -2 : 2));
            } else if (e.key === "Home") resize();
          }}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              resize((e.clientX / innerWidth) * 100);
          }}
        >
          <GripVertical />
        </div>
        <article>
          <div className="bar">
            <ImageIcon />
            <b>Preview</b>
            <div className="space" />
            <span role="status">
              {pending ? (
                <>
                  <LoaderCircle className="spin" />
                  Rendering…
                </>
              ) : failure ? (
                <span className="error">
                  {last ? "Last valid preview" : "Render failed"}
                </span>
              ) : (
                <>
                  <em />
                  Rendered in {last?.result.ms} ms
                </>
              )}
            </span>
            <i />
            <button title="Copy PNG" disabled={!ready} onClick={copy}>
              <Copy />
            </button>
          </div>
          <Preview
            key={documentKey}
            svg={last?.result.svg}
            labels={last?.result.labels ?? []}
            warnings={last?.result.warnings ?? []}
            overrides={settings.overrides}
            disabled={!ready}
            pending={pending}
            onOverrides={(overrides) => change({ overrides })}
            transparent={last?.input.transparent}
            diagramTheme={last?.input.style.theme}
          />
        </article>
      </section>
      {notice && (
        <output>
          {notice === "PNG copied" && <Check />}
          {notice}
        </output>
      )}
    </main>
  );
}
