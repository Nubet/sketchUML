import { useEffect, useState } from "react";
type Layout = { split: number; pane: "Code" | "Preview" };
const initial: Layout = { split: 38, pane: "Code" };
export function useLayout() {
  const [layout, set] = useState(initial);
  const [width, setWidth] = useState(1440);
  useEffect(() => {
    const measure = () => setWidth(Math.max(801, window.innerWidth));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const minSplit = Math.max(24, Math.ceil(30000 / width));
  const maxSplit = Math.min(70, Math.floor(100 - 34000 / width));
  const clamp = (percent: number) =>
    Math.max(minSplit, Math.min(maxSplit, percent));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("workspace") ?? "null");
      if (
        saved &&
        Number.isFinite(saved.split) &&
        saved.split >= 24 &&
        saved.split <= 70 &&
        ["Code", "Preview"].includes(saved.pane)
      )
        set(saved);
    } catch {
      /* Storage may be disabled. */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem("workspace", JSON.stringify(layout));
      } catch {
        /* Keep the in-memory layout. */
      }
    }, 120);
    return () => clearTimeout(id);
  }, [layout, loaded]);
  return {
    pane: layout.pane,
    split: clamp(layout.split),
    minSplit,
    maxSplit,
    show: (pane: Layout["pane"]) => set((prev) => ({ ...prev, pane })),
    resize: (split = initial.split) =>
      set((prev) => ({ ...prev, split: clamp(split) })),
  };
}
