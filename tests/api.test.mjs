import assert from "node:assert/strict";
import test from "node:test";
import { createCanvas } from "@napi-rs/canvas";
import { DOMParser, parseHTML } from "linkedom";
import * as engine from "@plantuml/mcp-js/engine.js";
import * as viz from "@viz-js/viz";
import { createParser } from "../src/api.ts";
import { seedSequence } from "../src/config.ts";
import { SketchUMLError } from "../src/options.ts";
import { createLayoutEngine } from "../src/plantuml/layout.mjs";
import { roleColors } from "../src/semantic.ts";

let graphviz;
globalThis.Viz ??= { instance: () => (graphviz ??= viz.instance()) };

const parse = createParser({
  layout: createLayoutEngine(engine),
  parseSvg: (svg) => new DOMParser().parseFromString(svg, "image/svg+xml"),
  measure: createCanvas(1, 1).getContext("2d"),
});

const sample = `@startuml
actor User
participant "Auth API" as API
database DB
User -> API : Sign in
API -> DB : Lookup
@enduml`;

test("createParser returns deterministic Excalidraw v2 elements with unique ids and groups", async () => {
  const first = await parse(sample, {
    preset: "artist-light",
    visual: "mixed",
    scheme: "ocean",
  });
  const second = await parse(sample, {
    preset: "artist-light",
    visual: "mixed",
    scheme: "ocean",
  });

  assert.deepEqual(first.files, {});
  assert.deepEqual(first.warnings, []);
  assert.ok(first.elements.length > 0);
  assert.equal(first.elements[0].seed, seedSequence.start);
  assert.equal(first.elements[1].seed, seedSequence.start + seedSequence.step);
  assert.equal(first.elements[0].index, "a0");
  assert.equal(first.elements[0].version, 1);
  assert.equal(first.elements[0].versionNonce, 0);
  assert.equal(first.elements[0].isDeleted, false);
  assert.equal(first.elements[0].frameId, null);
  assert.equal(first.elements[0].link, null);
  assert.equal(first.elements[0].locked, false);
  assert.equal(typeof first.elements[0].updated, "number");
  assert.equal(first.elements[0].created, first.elements[0].updated);

  const normalize = (elements) =>
    elements.map(
      ({
        id: _id,
        groupIds: _groupIds,
        boundElements: _boundElements,
        startBinding: _startBinding,
        endBinding: _endBinding,
        updated: _updated,
        created: _created,
        ...rest
      }) => rest,
    );
  assert.deepEqual(normalize(first.elements), normalize(second.elements));

  const firstIds = new Set(first.elements.map((element) => element.id));
  const secondIds = new Set(second.elements.map((element) => element.id));
  assert.equal(firstIds.size, first.elements.length);
  for (const id of firstIds) assert.ok(!secondIds.has(id));

  const firstGroups = new Set(
    first.elements.flatMap((element) => element.groupIds ?? []),
  );
  const secondGroups = new Set(
    second.elements.flatMap((element) => element.groupIds ?? []),
  );
  assert.ok(firstGroups.size > 0);
  for (const groupId of firstGroups) assert.ok(!secondGroups.has(groupId));
  assert.ok(first.labels.some((label) => label.text === "Sign in"));
  assert.equal(first.appState.theme, "light");
});

test("createParser elements load directly via Excalidraw restoreElements without conversion", async (t) => {
  const { build } = await import("esbuild");
  const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const dir = mkdtempSync(join(tmpdir(), "sketchuml-excalidraw-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { outputFiles } = await build({
    stdin: {
      contents: 'export { restoreElements } from "@excalidraw/excalidraw";',
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    loader: { ".css": "empty" },
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const file = join(dir, "excalidraw.mjs");
  writeFileSync(file, outputFiles[0].text);
  const { Element, HTMLElement } = parseHTML(
    "<!doctype html><html><body></body></html>",
  );
  globalThis.Element ??= Element;
  globalThis.HTMLElement ??= HTMLElement;
  globalThis.window ??= { devicePixelRatio: 1 };
  const { restoreElements } = await import(pathToFileURL(file).href);
  const result = await parse(sample);
  const restored = restoreElements(result.elements, null, {
    repairBindings: true,
  });
  assert.equal(restored.length, result.elements.length);
  for (let i = 0; i < result.elements.length; i++) {
    assert.equal(restored[i].id, result.elements[i].id);
    assert.equal(restored[i].index, result.elements[i].index);
    assert.equal(restored[i].seed, result.elements[i].seed);
    assert.equal(restored[i].version, result.elements[i].version);
  }
});

test("createParser supports light colorSpace for dark presets without double inversion", async () => {
  const resolved = await parse(sample, { preset: "artist-dark" });
  const lightSpace = await parse(sample, {
    preset: "artist-dark",
    colorSpace: "light",
  });

  assert.equal(resolved.appState.theme, "light");
  assert.equal(lightSpace.appState.theme, "dark");
  assert.ok(
    lightSpace.elements.some(
      (element) => element.backgroundColor === roleColors.storage[0],
    ),
  );
  await assert.rejects(
    () =>
      parse(sample, {
        preset: "artist-dark",
        transparent: true,
        paperInk: true,
        colorSpace: "light",
      }),
    (error) =>
      error instanceof SketchUMLError && error.code === "INVALID_ARGUMENTS",
  );
});

test("createParser reports typed validation, syntax, override and abort errors", async () => {
  await assert.rejects(
    () => parse("Alice -> Bob"),
    (error) =>
      error instanceof SketchUMLError && error.code === "INVALID_SOURCE",
  );
  await assert.rejects(
    () => parse("@startuml\nA -> B\nbad syntax here\n@enduml"),
    (error) =>
      error instanceof SketchUMLError &&
      error.code === "PLANTUML_SYNTAX_ERROR" &&
      error.line === 3,
  );
  await assert.rejects(
    () =>
      parse(sample, {
        overrides: { version: 1, elements: { x: { color: "red" } } },
      }),
    (error) =>
      error instanceof SketchUMLError && error.code === "INVALID_ARGUMENTS",
  );
  const controller = new AbortController();
  controller.abort(new Error("cancelled"));
  await assert.rejects(() => parse(sample, { signal: controller.signal }));
});

test("createParser applies overrides and reports unmatched warnings", async () => {
  const initial = await parse(sample);
  const target = initial.labels.find((label) => label.text === "Sign in");
  assert.ok(target);
  const updated = await parse(sample, {
    overrides: {
      version: 1,
      elements: {
        [target.id]: { color: "#e03131", fontSize: 28 },
        missing: { color: "#000000" },
      },
    },
  });
  const edited = updated.labels.find((label) => label.id === target.id);
  assert.equal(edited?.color, "#e03131");
  assert.equal(edited?.fontSize, 28);
  assert.equal(updated.warnings.length, 1);
  assert.equal(updated.warnings[0].code, "UNMATCHED_OVERRIDE");
});

test("createParser preserves AbortError and rejects darkRolePalette in light colorSpace", async () => {
  const abortingParser = createParser({
    layout: async () => {
      throw new DOMException("aborted", "AbortError");
    },
    parseSvg: (svg) => new DOMParser().parseFromString(svg, "image/svg+xml"),
    measure: createCanvas(1, 1).getContext("2d"),
  });
  await assert.rejects(
    () => abortingParser(sample),
    (error) => error?.name === "AbortError",
  );
  await assert.rejects(
    () =>
      parse(sample, {
        config: {
          preset: "artist-dark",
          style: { darkRolePalette: { storage: ["#112233", "#445566"] } },
        },
        colorSpace: "light",
      }),
    (error) =>
      error instanceof SketchUMLError && error.code === "INVALID_ARGUMENTS",
  );
});

test("layout engine skips offset on single-line startuml and handles errorLineNumber 0", async () => {
  const singleLineEngine = {
    renderSvg(_input, cb) {
      cb(
        JSON.stringify({
          valid: true,
          diagramType: "SequenceDiagram",
          svg: '<svg xmlns="http://www.w3.org/2000/svg"><text data-source-line="2">Hi</text></svg>',
        }),
      );
    },
  };
  const svg = await createLayoutEngine(singleLineEngine)(
    "@startuml A -> B @enduml",
  );
  assert.match(svg, /data-source-line="2"/);

  const zeroLineEngine = {
    renderSvg(_input, cb) {
      cb(
        JSON.stringify({
          valid: false,
          errorLineNumber: 0,
          errorMessage: "boom",
        }),
      );
    },
  };
  await assert.rejects(
    () => createLayoutEngine(zeroLineEngine)("@startuml\nA -> B\n@enduml"),
    (error) =>
      error instanceof SketchUMLError &&
      error.code === "PLANTUML_SYNTAX_ERROR" &&
      error.line === undefined,
  );
});

test("API rejects non-string sources before style and layout processing", async () => {
  for (const source of [null, undefined, 123, {}, [], ""]) {
    await assert.rejects(
      () => parse(source),
      (error) =>
        error instanceof SketchUMLError && error.code === "INVALID_SOURCE",
    );
  }
});

test("API abort rejects before an in-flight layout finishes", async () => {
  let finish;
  const controller = new AbortController();
  const pending = createParser({
    layout: () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  })(sample, { signal: controller.signal });
  controller.abort();
  try {
    await assert.rejects(pending, { name: "AbortError" });
  } finally {
    finish("<svg/>");
  }
});

test("layout skips cancelled queued work and continues after it", async () => {
  const callbacks = [];
  const layout = createLayoutEngine({
    renderSvg: (_input, cb) => callbacks.push(cb),
  });
  const controller = new AbortController();
  const first = layout(sample);
  const skipped = layout(sample, {}, controller.signal);
  const last = layout(sample);
  const rejected = assert.rejects(skipped, { name: "AbortError" });
  await Promise.resolve();
  controller.abort();
  callbacks.shift()(JSON.stringify({ valid: true, svg: "<svg />" }));
  await first;
  await rejected;
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(callbacks.length, 1);
  callbacks.shift()(JSON.stringify({ valid: true, svg: "<svg />" }));
  await last;
});
