import { execFileSync } from "node:child_process";
import {
  globSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";

const root = resolve(import.meta.dirname, "..");
const outdir = resolve(root, "dist/lib");
rmSync(outdir, { recursive: true, force: true });
mkdirSync(outdir, { recursive: true });

const common = {
  bundle: true,
  format: "esm",
  target: "es2022",
  external: [
    "@excalidraw/common",
    "@napi-rs/canvas",
    "@plantuml/mcp-js",
    "@plantuml/mcp-js/*",
    "@viz-js/viz",
    "linkedom",
  ],
};

await Promise.all([
  build({
    ...common,
    entryPoints: [resolve(root, "src/lib/node.mjs")],
    outfile: resolve(outdir, "node.mjs"),
    platform: "node",
    target: "node24",
  }),
  build({
    ...common,
    entryPoints: [resolve(root, "src/lib/browser.mjs")],
    outfile: resolve(outdir, "browser.mjs"),
    platform: "browser",
  }),
]);

execFileSync(
  process.execPath,
  [
    resolve(root, "node_modules/typescript/bin/tsc"),
    "-p",
    resolve(root, "tsconfig.lib.json"),
  ],
  { stdio: "inherit" },
);

for (const relative of globSync("**/*.d.ts", {
  cwd: resolve(outdir, "types"),
})) {
  const file = resolve(outdir, "types", relative);
  const content = readFileSync(file, "utf8");
  const rewritten = content
    .replace(/(\bfrom\s+["']\.[^"']+)\.ts(["'])/g, "$1.js$2")
    .replace(
      /(\bimport\s*\(\s*["']\.[^"']+?)(?:\.ts)?(["']\s*\))/g,
      (_, prefix, suffix) =>
        /\.(?:js|mjs|cjs)$/.test(prefix)
          ? `${prefix}${suffix}`
          : `${prefix}.js${suffix}`,
    );
  if (rewritten !== content) writeFileSync(file, rewritten);
}

writeFileSync(
  resolve(outdir, "index.d.ts"),
  'export * from "./types/lib/index.js";\n',
);
