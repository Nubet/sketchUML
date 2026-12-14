import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Scan, Maximize, Minimize } from "lucide-react";
import { useViewport } from "../lib/useViewport";
export default function Preview({
  svg,
  transparent,
  diagramTheme,
}: {
  svg?: string;
  transparent?: boolean;
  diagramTheme?: string;
}) {
  const area = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [url, setUrl] = useState("");

  const { surface, handlers, size, setSize, zoom, view, adjust, reset } =
    useViewport();
  const [expanded, setExpanded] = useState(false);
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

  return (
    <div
      ref={area}
      data-theme={diagramTheme}
      className={[
        "canvas",
        transparent ? "checker" : "",
        expanded ? "expanded" : "",
      ].join(" ")}
      onKeyDown={(e) => {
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
        {url ? (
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
