import { useCallback, useEffect, useRef, useState } from "react";
import type { RenderInput, Failure, Result } from "./contract";
export function useRender(input: RenderInput | null) {
  const [manual, refresh] = useState(0);
  const previous = useRef(0);
  const render = useCallback(() => refresh((n) => n + 1), []);
  const [last, setLast] = useState<{ input: RenderInput; result: Result }>();
  const [failure, setFailure] = useState<Failure>();
  const [pending, setPending] = useState(true);
  useEffect(() => {
    if (!input) return;
    const controller = new AbortController();
    setPending(true);
    setFailure(undefined);
    const immediate = manual !== previous.current;
    previous.current = manual;
    const timeout = setTimeout(
      async () => {
        try {
          const response = await fetch("/api/render", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
            signal: controller.signal,
          });
          const data: Result | Failure = await response.json();
          if (controller.signal.aborted) return;
          if ("error" in data) setFailure(data);
          else setLast({ input, result: data });
        } catch {
          if (!controller.signal.aborted)
            setFailure({ error: "Cannot reach the renderer. Try again." });
        } finally {
          if (!controller.signal.aborted) setPending(false);
        }
      },
      immediate ? 0 : 450,
    );
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [input, manual]);
  return { last, failure, pending, render };
}
