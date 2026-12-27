import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import test from "node:test";
import { build } from "esbuild";

test("built Node library parses PlantUML offline without network access", async () => {
  const { parsePlantUMLToExcalidraw, SketchUMLError } =
    await import("../dist/lib/node.mjs");
  const previousFetch = globalThis.fetch;
  globalThis.fetch = () => {
    throw new Error("offline");
  };
  try {
    const result = await parsePlantUMLToExcalidraw(
      "@startuml\nclass Order\nclass Customer\nCustomer --> Order\n@enduml",
      { visual: "mixed", scheme: "ocean" },
    );
    assert.ok(result.elements.length > 0);
    assert.deepEqual(result.files, {});
    assert.equal(result.appState.theme, "light");
    const arrow = result.elements.find((element) => element.type === "arrow");
    assert.ok(arrow?.startBinding?.elementId);
    assert.ok(arrow?.endBinding?.elementId);
    assert.equal(arrow.index.startsWith("a"), true);
    assert.doesNotMatch(
      readFileSync("dist/lib/node.mjs", "utf8"),
      /["']@excalidraw\/excalidraw["']/,
    );
    await assert.rejects(
      () => parsePlantUMLToExcalidraw("@startuml\nA -> B\nbad syntax\n@enduml"),
      (error) =>
        error instanceof SketchUMLError &&
        error.code === "PLANTUML_SYNTAX_ERROR" &&
        error.line === 3,
    );
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("built browser library excludes Node runtime dependencies and emits types", async () => {
  const browserSource = readFileSync("dist/lib/browser.mjs", "utf8");
  assert.doesNotMatch(
    browserSource,
    /["'](?:@napi-rs\/canvas|linkedom|node:|@excalidraw\/excalidraw)/,
  );
  assert.ok(existsSync("dist/lib/index.d.ts"));
  assert.ok(existsSync("dist/lib/types/lib/index.d.ts"));
  for (const relative of globSync("**/*.d.ts", { cwd: "dist/lib/types" })) {
    const content = readFileSync("dist/lib/types/" + relative, "utf8");
    assert.doesNotMatch(content, /from\s+["']\.[^"']*\.ts["']/);
    assert.doesNotMatch(
      content,
      /import\(\s*["']\.[^"']*(?<!\.js|\.mjs|\.cjs)["']\s*\)/,
    );
  }

  const bundled = await build({
    entryPoints: ["dist/lib/browser.mjs"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    external: ["@plantuml/mcp-js/*", "@viz-js/viz"],
  });
  assert.ok(bundled.outputFiles[0].text.length > 0);
});
