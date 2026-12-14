import { useEffect, useRef, useState } from "react";

type Point = { x: number; y: number };
type View = Point & { scale?: number };
const origin = { x: 0, y: 0 };
function gesture(points: Map<number, Point>) {
  const [a, b] = points.values();
  if (!b) return { ...a, span: 0 };
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    span: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

export function useViewport() {
  const surface = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>()).current;
  const [size, setSize] = useState({ w: 1, h: 1 });
  const [fit, setFit] = useState(1);
  const [view, setView] = useState<View>(origin);
  const zoom = view.scale ?? fit;
  function reset(scale?: number) {
    setView({ ...origin, scale });
  }
  // Keep the same diagram coordinate under the pointer or pinch midpoint.
  function adjust(factor: number, from = origin, to = from) {
    setView((prev) => {
      const old = prev.scale ?? fit;
      const scale = Math.min(8, Math.max(Math.min(fit, 0.05), old * factor));
      return {
        scale,
        x: to.x + ((prev.x - from.x) * scale) / old,
        y: to.y + ((prev.y - from.y) * scale) / old,
      };
    });
  }
  useEffect(() => {
    const el = surface.current!;
    const observer = new ResizeObserver(
      ([
        {
          contentRect: { width, height },
        },
      ]) => {
        if (width && height)
          setFit(
            Math.min(
              2,
              Math.max(1, width - 32) / size.w,
              Math.max(1, height - 32) / size.h,
            ),
          );
      },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [size]);
  function point(e: { clientX: number; clientY: number }) {
    const r = surface.current!.getBoundingClientRect();
    return {
      x: e.clientX - r.left - r.width / 2,
      y: e.clientY - r.top - r.height / 2,
    };
  }
  useEffect(() => {
    const el = surface.current!;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const delta = e.deltaMode ? e.deltaY * 16 : e.deltaY;
      adjust(Math.exp(-Math.max(-200, Math.min(200, delta)) * 0.002), point(e));
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [fit]);
  const handlers: React.HTMLAttributes<HTMLDivElement> = {
    onPointerDown(e) {
      if (e.button !== 0 || pointers.size >= 2) return;
      e.currentTarget.focus({ preventScroll: true });
      e.currentTarget.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, point(e));
    },
    onPointerMove(e) {
      if (!pointers.has(e.pointerId)) return;
      const before = gesture(pointers);
      pointers.set(e.pointerId, point(e));
      const after = gesture(pointers);
      adjust(
        before.span && after.span ? after.span / before.span : 1,
        before,
        after,
      );
    },
    onLostPointerCapture(e) {
      pointers.delete(e.pointerId);
    },
    onDoubleClick() {
      reset();
    },
  };
  return { surface, handlers, size, setSize, zoom, view, adjust, reset };
}
