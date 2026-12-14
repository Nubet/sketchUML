import { fork, type ChildProcess } from "node:child_process";
import path from "node:path";
import type { RenderInput, Result, Failure } from "../lib/contract";

type State = { child?: ChildProcess; tail: Promise<void>; count: number };
const local = globalThis as typeof globalThis & { sketchEngine?: State };
const state: State = (local.sketchEngine ??= {
  tail: Promise.resolve(),
  count: 0,
});
function run(input: RenderInput) {
  return new Promise<Result | Failure>((resolve) => {
    if (state.child && !state.child.connected) state.child = undefined;
    const child = (state.child ??= fork(
      /* turbopackIgnore: true */ path.join(
        process.cwd(),
        "server",
        "engine.mjs",
      ),
      [],
      {
        cwd: path.dirname(process.cwd()),
        execArgv: ["--max-old-space-size=384"],
        stdio: ["ignore", "ignore", "inherit", "ipc"],
        env: {
          ...process.env,
          NODE_OPTIONS: "",
          PLANTUML_SECURITY_PROFILE: "SANDBOX",
        },
      },
    ));
    const failed = () => {
      state.child = undefined;
      child.kill();
      finish({
        error: "Renderer stopped or timed out. Try a smaller diagram.",
      });
    };
    const timer = setTimeout(failed, 25000);
    function finish(result: Result | Failure) {
      clearTimeout(timer);
      child.off("exit", failed).off("error", failed).off("message", finish);
      resolve(result);
    }
    child.once("exit", failed).once("error", failed).once("message", finish);
    child.send(input);
  });
}
export async function render(input: RenderInput, signal: AbortSignal) {
  if (state.count >= 4) return { error: "Renderer is busy. Please retry." };
  state.count++;
  const request = state.tail.then(() =>
    signal.aborted ? { error: "Cancelled" } : run(input),
  );
  state.tail = request.then(
    () => {},
    () => {},
  );
  try {
    return await request;
  } finally {
    state.count--;
  }
}
