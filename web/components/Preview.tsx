import TextInspector from "./TextInspector";
import type { TextLabel } from "../lib/contract";
import type { ElementOverrides } from "../../src/elements/overrides";
import { useEffect, useRef, useState } from "react";
import {
  Type,
  Check,
  Minus,
  Plus,
  Scan,
  Maximize,
  Minimize,
} from "lucide-react";
import { useViewport } from "../lib/useViewport";
export default function Preview({
  svg,
  labels,
  warnings,
  overrides,
  onOverrides,
  disabled,
  pending,
  transparent,
  diagramTheme,
}: {
  svg?: string;
  labels: TextLabel[];
  warnings: import("../../src/diagnostics.ts").Diagnostic[];
  overrides?: ElementOverrides;
  onOverrides: (value: ElementOverrides) => void;
  disabled: boolean;
  pending: boolean;
  transparent?: boolean;
  diagramTheme?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [selected, select] = useState("");
  const area = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [url, setUrl] = useState("");

  const { surface, handlers, size, setSize, zoom, view, adjust, reset } =
    useViewport();
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!editing) return;
    function exitEditing(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (
        event.target === document.body ||
        area.current?.contains(event.target as Node)
      ) {
        setEditing(false);
      }
    }
    document.addEventListener("keydown", exitEditing);
    return () => document.removeEventListener("keydown", exitEditing);
  }, [editing]);
  const maximized = full || expanded;
  async function toggle() {
    if (expanded) return setExpanded(false);
    if (document.fullscreenElement) return document.exitFullscreen();
    try {
      await area.current!.requestFullscreen();
    } catch {
      setExpanded(true);
    }
  }
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === area.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  useEffect(() => {
    if (!svg) return;
    const u = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    setUrl(u);

    return () => URL.revokeObjectURL(u);
  }, [svg]);

  useEffect(() => {
    const texts = area.current?.querySelectorAll(".editable-diagram text");
    texts?.forEach((text, i) => {
      text.classList.toggle("selected-text", labels[i]?.id === selected);
    });
  }, [svg, labels, selected, editing]);

  return (
    <div
      ref={area}
      data-theme={diagramTheme}
      className={[
        "canvas",
        editing ? "editing-text" : "",
        transparent ? "checker" : "",
        expanded ? "expanded" : "",
      ].join(" ")}
      onKeyDown={(e) => {
        if (
          (e.target as HTMLElement).closest(
            "input,select,textarea,button,aside",
          )
        )
          return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        switch (e.key.toLowerCase()) {
          case "+":
          case "=":
            adjust(1.2);
            break;
          case "-":
            adjust(1 / 1.2);
            break;
          case "0":
            reset();
            break;
          case "1":
            reset(1);
            break;
          case "f":
            toggle();
            break;
          case "escape":
            setEditing(false);
            setExpanded(false);
            break;
          default:
            return;
        }
        e.preventDefault();
      }}
    >
      <div
        className="drag"
        ref={surface}
        tabIndex={0}
        role="region"
        aria-label="Diagram preview. Plus and minus to zoom, 0 to fit, 1 for actual size, F for fullscreen."
        {...handlers}
      >
        {editing && svg ? (
          <div
            className="editable-diagram"
            style={{
              width: size.w * zoom,
              height: size.h * zoom,
              transform: "translate(" + view.x + "px," + view.y + "px)",
            }}
            onPointerDown={(e) => {
              if ((e.target as Element).closest("text")) e.stopPropagation();
            }}
            onClick={(e) => {
              const target = (e.target as Element).closest("text");
              if (!target) return;
              const texts = Array.from(
                e.currentTarget.querySelectorAll("text"),
              );
              const label = labels[texts.indexOf(target as SVGTextElement)];
              if (label) select(label.id);
            }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : url ? (
          <img
            alt="Rendered UML diagram"
            draggable={false}
            src={url}
            onLoad={(e) =>
              setSize({
                w: e.currentTarget.naturalWidth,
                h: e.currentTarget.naturalHeight,
              })
            }
            style={{
              width: size.w * zoom,
              height: size.h * zoom,
              transform: "translate(" + view.x + "px," + view.y + "px)",
            }}
          />
        ) : (
          <span>Waiting for diagram</span>
        )}
      </div>
      <button
        className="edit-text-toggle"
        aria-pressed={editing}
        disabled={!svg}
        onClick={() => setEditing(!editing)}
      >
        {editing ? <Check /> : <Type />}
        {editing ? "Done editing" : "Edit text"}
      </button>
      {svg && (
        <div hidden={!editing}>
          <TextInspector
            labels={labels}
            warnings={warnings}
            selected={selected}
            select={select}
            overrides={overrides}
            change={onOverrides}
            disabled={disabled}
            pending={pending}
          />
        </div>
      )}
      <div className="zoom">
        <button title="Zoom out (-)" onClick={() => adjust(1 / 1.2)}>
          <Minus />
        </button>
        <button title="Actual size (1)" onClick={() => reset(1)}>
          {Math.round(zoom * 100)}%
        </button>
        <button title="Zoom in (+)" onClick={() => adjust(1.2)}>
          <Plus />
        </button>
        <i />
        <button
          title="Fit to viewport (0)"
          aria-pressed={view.scale === undefined}
          onClick={() => reset()}
        >
          <Scan />
        </button>

        <button
          title={maximized ? "Exit fullscreen (F)" : "Fullscreen preview (F)"}
          onClick={toggle}
        >
          {maximized ? <Minimize /> : <Maximize />}
        </button>
      </div>
    </div>
  );
}
