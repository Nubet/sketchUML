"use client";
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
} from "lucide-react";
import {
  maxBytes,
  type Example,
  type RenderInput,
  type Settings,
} from "../lib/contract";
import { isStyle, presets } from "../../src/styles";
import Toolbar, { closeMenus } from "./Toolbar";
import { pngBlob } from "../lib/files";
import { useRender } from "../lib/useRender";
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
  const [split, setSplit] = useState(37);
  const [notice, setNotice] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const { last, failure, pending, render } = useRender(input);
  useEffect(() => {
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
        )
          settings = saved;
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
    if (input)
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
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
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
      <Toolbar
        examples={examples}
        settings={settings}
        dark={dark}
        toggleTheme={toggleTheme}
        change={change}
        result={ready ? last.result : undefined}
        copy={copy}
      />
      <section style={{ "--split": split + "%" } as React.CSSProperties}>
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
              title="Open .puml file"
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
                change={(source) => change({ source })}
                dark={dark}
                failure={failure}
                cursor={setCursor}
              />
            )}
          </div>
          {failure && (
            <div role="alert">
              {failure.error}
              {last && " Showing last valid preview."}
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
          onKeyDown={(e) => {
            if (["ArrowLeft", "ArrowRight"].includes(e.key))
              setSplit(
                Math.max(
                  24,
                  Math.min(70, split + (e.key === "ArrowLeft" ? -2 : 2)),
                ),
              );
          }}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              setSplit(
                Math.min(70, Math.max(24, (e.clientX / innerWidth) * 100)),
              );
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
                "Render failed"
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
            svg={last?.result.svg}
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
