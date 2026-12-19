import { build } from "esbuild";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
await build({
  stdin: {
    contents:
      'export * from "./src/excalidraw/scene.js"; export {Fonts,setCustomTextMetricsProvider} from "@excalidraw/excalidraw";',
    resolveDir: root,
  },
  bundle: true,
  minify: true,
  legalComments: "eof",
  format: "esm",
  platform: "node",
  outfile: resolve(root, "dist/scene.mjs"),
  loader: { ".css": "empty" },
  define: {
    "process.env.NODE_ENV": '"production"',
    setTimeout: "runtimeTimeout",
  },
  banner: {
    js: "const runtimeTimeout = (...args) => { const timer = globalThis.setTimeout(...args); timer.unref(); return timer; };",
  },
});
