import "./build-scene.mjs";
import { build } from "esbuild";
import { chmodSync } from "node:fs";

await build({
  entryPoints: ["cli/index.mjs"],
  outfile: "dist/cli.mjs",
  bundle: true,
  packages: "external",
  external: ["#scene"],
  platform: "node",
  target: "node24",
  format: "esm",
});
chmodSync("dist/cli.mjs", 0o755);
