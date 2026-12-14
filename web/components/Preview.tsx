import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Scan, Maximize, Minimize, RotateCcw } from "lucide-react";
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
  const [fit, setFit] = useState(1);
  const [scale, setScale] = useState<number>();
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [size, setSize] = useState({ w: 1, h: 1 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const zoom = scale ?? fit;
  function adjust(factor: number) {
    setScale(Math.min(8, Math.max(0.05, zoom * factor)));
  }
  function reset(value?: number) {
    setScale(value);
    setPan({ x: 0, y: 0 });
  }
  useEffect(() => {
    if (!svg) return;
    const u = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    setUrl(u);
    reset();
    return () => URL.revokeObjectURL(u);
  }, [svg]);
  useEffect(() => {
    const el = area.current!;
    const resize = () =>
      setFit(
        Math.min(
          (el.clientWidth - 64) / size.w,
          (el.clientHeight - 112) / size.h,
          2,
        ),
      );
    const obs = new ResizeObserver(resize);
    obs.observe(el);
    const fullscreen = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      obs.disconnect();
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [size]);
  return (
    <div
      ref={area}
      data-theme={diagramTheme}
      className={"canvas" + (transparent ? " checker" : "")}
    >
      <div
        className="drag"
        onWheel={(e) => adjust(e.deltaY < 0 ? 1.12 : 1 / 1.12)}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current)
            setPan({
              x: e.clientX - drag.current.x,
              y: e.clientY - drag.current.y,
            });
        }}
        onLostPointerCapture={() => (drag.current = null)}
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
              transform: "translate(" + pan.x + "px," + pan.y + "px)",
            }}
          />
        ) : (
          <span>Waiting for diagram</span>
        )}
      </div>
      <div className="zoom">
        <button title="Zoom out" onClick={() => adjust(1 / 1.2)}>
          <Minus />
        </button>
        <button title="Reset zoom" onClick={() => reset(1)}>
          {Math.round(zoom * 100)}%
        </button>
        <button title="Zoom in" onClick={() => adjust(1.2)}>
          <Plus />
        </button>
        <i />
        <button title="Fit to viewport" onClick={() => reset()}>
          <Scan />
        </button>
        <button title="Reset view to 100%" onClick={() => reset(1)}>
          <RotateCcw />
        </button>
        <i />
        <button
          title="Fullscreen preview"
          onClick={() =>
            full ? document.exitFullscreen() : area.current?.requestFullscreen()
          }
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
    </div>
  );
}
