import { useCallback, useEffect, useRef, useState } from "react";
import type { RenderInput, Failure, Result } from "./contract";
let runtime:
  | Promise<{
      render: (input: RenderInput, signal?: AbortSignal) => Promise<Result>;
    }>
  | undefined;
function loadRenderer() {
  const url = "/renderer/index.js";
  return (runtime ??= import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ url
  ).catch((error) => {
    runtime = undefined;
    throw error;
  }));
}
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
          if (controller.signal.aborted) return;
          const renderer = await loadRenderer();
          if (controller.signal.aborted) return;
          const data = await renderer.render(input, controller.signal);
          if (controller.signal.aborted) return;
          setLast({ input, result: data });
        } catch (error) {
          if (!controller.signal.aborted)
            setFailure({
              error:
                error instanceof Error
                  ? error.message
                  : "Unable to render diagram.",
              line: (error as Failure)?.line,
            });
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
