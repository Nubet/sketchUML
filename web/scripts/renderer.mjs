import { build } from "esbuild";
import { cpSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "../..");
const output = resolve(root, "web/public/renderer");
mkdirSync(output, { recursive: true });
await build({
  entryPoints: {
    index: resolve(root, "src/runtime/browser.mjs"),
    "layout-worker": resolve(root, "src/runtime/layout-worker.mjs"),
  },
  outdir: output,
  bundle: true,
  // Excalidraw derives the font worker URL from its own module. Keep that
  // dynamic import separate so it points to a worker, not the main bundle.
  splitting: true,
  chunkNames: "chunks/[name]-[hash]",
  minify: true,
  format: "esm",
  platform: "browser",
  loader: { ".css": "empty" },
  // Monaco exposes AMD's define globally; bundled UMD dependencies must use
  // their module exports rather than accidentally registering with Monaco.
  define: { "process.env.NODE_ENV": '"production"', define: "undefined" },
});
cpSync(
  resolve(root, "node_modules/@excalidraw/excalidraw/dist/prod/fonts"),
  resolve(output, "fonts"),
  { recursive: true },
);
