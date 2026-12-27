import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { createCanvas } from "@napi-rs/canvas";
import { DOMParser, parseHTML } from "linkedom";
import { build } from "esbuild";
import * as engine from "@plantuml/mcp-js/engine.js";
import * as viz from "@viz-js/viz";
import { createParser } from "../src/api.ts";
import { createLayoutEngine } from "../src/plantuml/layout.mjs";
import { adapt } from "../src/geometry/svg.ts";
import { excalidrawPreset } from "../src/config.ts";
import { defaultPreset, renderConfig } from "../src/styles.ts";

let graphviz;
globalThis.Viz ??= { instance: () => (graphviz ??= viz.instance()) };

const geometry = {
  parseSvg: (svg) => new DOMParser().parseFromString(svg, "image/svg+xml"),
  measure: createCanvas(1, 1).getContext("2d"),
};

const parse = createParser({
  layout: createLayoutEngine(engine),
  ...geometry,
});

test("editable class diagram emits bound UML arrows, arrowheads, class groups and title bands", async () => {
  const svg = readFileSync("examples/fulfillment/original.svg", "utf8");
  const preset = renderConfig(defaultPreset.style, 1, false);
  preset.mode = "editable";
  const elements = adapt(svg, preset, geometry);

  const ids = new Set(elements.map((e) => e.id).filter(Boolean));
  const arrows = elements.filter((e) => e.type === "arrow");
  assert.equal(arrows.length, 6);

  for (const arrow of arrows) {
    assert.ok(arrow.start?.id && ids.has(arrow.start.id));
    assert.ok(arrow.end?.id && ids.has(arrow.end.id));
  }

  const heads = arrows.flatMap((a) =>
    [a.startArrowhead, a.endArrowhead].filter(Boolean),
  );
  assert.ok(heads.includes("triangle_outline"));
  assert.ok(heads.includes("diamond"));
  assert.ok(heads.includes("diamond_outline"));

  const classBox = elements.find(
    (e) => e.type === "rectangle" && e.id === "ent0002",
  );
  assert.ok(classBox?.groupIds?.length === 1);
  const classText = elements.find((e) => e.text === "PurchaseOrder");
  assert.deepEqual(classText?.groupIds, classBox.groupIds);
  const packageText = elements.find((e) => e.text === "Order management");
  assert.equal(packageText?.groupIds, undefined);

  const bands = elements.filter(
    (e) =>
      e.type === "rectangle" &&
      e.strokeColor === "transparent" &&
      e.roughness === 0,
  );
  assert.ok(bands.length >= 2);
});

test("editable sequence diagram converts messages and self-calls to arrows without binding to head boxes", async () => {
  const source = `@startuml
actor User
participant "Auth API" as API
User -> API : Login
API -> API : Verify
API -->> User : Token
@enduml`;
  const result = await parse(source);
  const arrows = result.elements.filter((e) => e.type === "arrow");
  assert.equal(arrows.length, 3);
  for (const arrow of arrows) {
    assert.equal(arrow.start, undefined);
    assert.equal(arrow.end, undefined);
  }
  const heads = arrows.map((a) => a.endArrowhead ?? a.startArrowhead);
  assert.ok(heads.includes("triangle"));
  assert.ok(heads.includes("arrow"));
  assert.ok(arrows.some((a) => a.strokeStyle === "dashed"));
  assert.ok(arrows.some((a) => a.points.length >= 4));
});

test("editable use-case diagram groups actors without binding links to head ellipse", async () => {
  const svg = readFileSync("examples/use-case/original.svg", "utf8");
  const preset = renderConfig(defaultPreset.style, 1, false);
  preset.mode = "editable";
  const elements = adapt(svg, preset, geometry);
  const arrows = elements.filter((e) => e.type === "arrow");
  assert.ok(arrows.length > 0);
  const headEllipses = elements.filter(
    (e) => e.type === "ellipse" && e.width === e.height && e.id,
  );
  for (const arrow of arrows) {
    for (const head of headEllipses) {
      assert.notEqual(arrow.start?.id, head.id);
      assert.notEqual(arrow.end?.id, head.id);
    }
  }
});

test("elbow option marks orthogonal multi-segment routes with valid fixedSegments", () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" data-diagram-type="CLASS">
    <g class="entity" id="a"><rect x="10" y="10" width="60" height="30" fill="#F1F1F1" stroke="#181818"/></g>
    <g class="entity" id="b"><rect x="150" y="110" width="60" height="30" fill="#F1F1F1" stroke="#181818"/></g>
    <g class="link" data-entity-1="a" data-entity-2="b">
      <path d="M40 40 L40 80 L180 80 L180 110" fill="none" stroke="#181818"/>
    </g>
  </svg>`;
  const preset = structuredClone(excalidrawPreset);
  preset.mode = "editable";
  preset.elbow = true;
  const elements = adapt(svg, preset, geometry);
  const arrow = elements.find((e) => e.type === "arrow");
  assert.equal(arrow.elbowed, true);
  assert.equal(arrow.roundness, null);
  assert.equal(arrow.fixedSegments.length, 1);
  assert.equal(arrow.fixedSegments[0].index, 2);
  assert.equal(arrow.start.id, "a");
  assert.equal(arrow.end.id, "b");
  assert.equal(arrow.endArrowhead, null);
});

test("editable output converts cleanly via convertToExcalidrawElements and primitives mode stays raw", async (t) => {
  const primitives = await parse(
    "@startuml\nclass A\nclass B\nA --> B\n@enduml",
    { mode: "primitives" },
  );
  assert.equal(primitives.elements.filter((e) => e.type === "arrow").length, 0);

  const editable = await parse(
    "@startuml\nclass A\nclass B\nA <|-- B\n@enduml",
    { mode: "editable" },
  );
  const dir = mkdtempSync(join(tmpdir(), "sketchuml-editable-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { outputFiles } = await build({
    stdin: {
      contents:
        'export { convertToExcalidrawElements, setCustomTextMetricsProvider } from "@excalidraw/excalidraw";',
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
  const { convertToExcalidrawElements, setCustomTextMetricsProvider } =
    await import(pathToFileURL(file).href);
  const measure = createCanvas(1, 1).getContext("2d");
  setCustomTextMetricsProvider({
    getLineWidth(text, font) {
      measure.font = font;
      return measure.measureText(text).width;
    },
  });
  const converted = convertToExcalidrawElements(editable.elements);
  const arrow = converted.find((e) => e.type === "arrow");
  assert.ok(arrow);
  assert.ok(arrow.startBinding?.elementId);
  assert.ok(arrow.endBinding?.elementId);
  const ids = new Set(converted.map((e) => e.id));
  assert.ok(ids.has(arrow.startBinding.elementId));
  assert.ok(ids.has(arrow.endBinding.elementId));
});
