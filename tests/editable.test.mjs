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
import { materializeElements } from "../src/elements/excalidraw.ts";
import { createLayoutEngine } from "../src/plantuml/layout.mjs";
import { adapt } from "../src/geometry/svg.ts";
import { excalidrawPreset } from "../src/config.ts";
import {
  evenOutRoute,
  lengthenRouteEnds,
} from "../src/geometry/editable/route.ts";
import { TITLE_BAND_STROKE_CLEARANCE } from "../src/geometry/editable/title-band.ts";
import { resolveFamily } from "../src/geometry/editable/families/index.ts";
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
    assert.equal(arrow.startBinding, null);
    assert.equal(arrow.endBinding, null);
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

test("editable output yields bound Excalidraw v2 elements directly and primitives mode stays raw", async (t) => {
  const primitives = await parse(
    "@startuml\nclass A\nclass B\nA --> B\n@enduml",
    { mode: "primitives" },
  );
  assert.equal(primitives.elements.filter((e) => e.type === "arrow").length, 0);
  const line = primitives.elements.find((e) => e.type === "line");
  assert.equal(line?.polygon, false);
  assert.ok(line.width >= 0 && line.height >= 0);

  const editable = await parse(
    "@startuml\nclass A\nclass B\nA <|-- B\n@enduml",
    { mode: "editable" },
  );
  const arrow = editable.elements.find((e) => e.type === "arrow");
  assert.ok(arrow?.startBinding?.elementId);
  assert.ok(arrow?.endBinding?.elementId);
  assert.equal(arrow.startBinding.mode, "orbit");
  assert.equal(arrow.endBinding.mode, "orbit");
  assert.equal("start" in arrow, false);
  assert.equal("end" in arrow, false);
  const byId = new Map(editable.elements.map((e) => [e.id, e]));
  assert.ok(
    byId
      .get(arrow.startBinding.elementId)
      ?.boundElements?.some((b) => b.id === arrow.id && b.type === "arrow"),
  );
  assert.ok(
    byId
      .get(arrow.endBinding.elementId)
      ?.boundElements?.some((b) => b.id === arrow.id && b.type === "arrow"),
  );

  const dir = mkdtempSync(join(tmpdir(), "sketchuml-editable-"));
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
  const restored = restoreElements(editable.elements, null, {
    repairBindings: true,
  });
  const restoredArrow = restored.find((e) => e.type === "arrow");
  const ids = new Set(restored.map((e) => e.id));
  assert.equal(
    restoredArrow.startBinding.elementId,
    arrow.startBinding.elementId,
  );
  assert.equal(restoredArrow.endBinding.elementId, arrow.endBinding.elementId);
  assert.equal(restoredArrow.index, arrow.index);
  assert.ok(ids.has(restoredArrow.startBinding.elementId));
  assert.ok(ids.has(restoredArrow.endBinding.elementId));
});

test("component diagrams bind arrows to main box instead of decorative icon prongs", async () => {
  const result = await parse(
    '@startuml\ncomponent "API" as api\ncomponent "DB" as db\napi --> db\n@enduml',
  );
  const byId = new Map(
    result.elements.filter((e) => e.id).map((e) => [e.id, e]),
  );
  const arrow = result.elements.find((e) => e.type === "arrow");
  assert.ok(arrow?.startBinding?.elementId && arrow?.endBinding?.elementId);
  const startShape = byId.get(arrow.startBinding.elementId);
  const endShape = byId.get(arrow.endBinding.elementId);
  assert.ok(startShape.width > 20 && startShape.height > 20);
  assert.ok(endShape.width > 20 && endShape.height > 20);
});

test("editable arrows preserve style opacity and snap sub-pixel diagonals cleanly", async () => {
  const faded = await parse("@startuml\nclass A\nclass B\nA --> B\n@enduml", {
    opacity: 40,
  });
  const arrows = faded.elements.filter((e) => e.type === "arrow");
  assert.ok(arrows.length > 0);
  for (const arrow of arrows) assert.equal(arrow.opacity, 40);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" data-diagram-type="CLASS">
    <g class="entity" id="a"><rect x="10" y="10" width="60" height="30" fill="#F1F1F1" stroke="#181818"/></g>
    <g class="entity" id="b"><rect x="150" y="110" width="60" height="30" fill="#F1F1F1" stroke="#181818"/></g>
    <g class="link" data-entity-1="a" data-entity-2="b">
      <path d="M40 40 L40 80 L40.5 80.5 L180 80.5 L180 110" fill="none" stroke="#181818"/>
    </g>
  </svg>`;
  const preset = structuredClone(excalidrawPreset);
  preset.mode = "editable";
  preset.elbow = true;
  const elements = adapt(svg, preset, geometry);
  const arrow = elements.find((e) => e.type === "arrow");
  assert.equal(arrow.elbowed, true);
  for (let i = 1; i < arrow.points.length; i++) {
    assert.ok(
      arrow.points[i][0] === arrow.points[i - 1][0] ||
        arrow.points[i][1] === arrow.points[i - 1][1],
    );
  }
  for (const segment of arrow.fixedSegments) {
    assert.ok(
      segment.start[0] === segment.end[0] ||
        segment.start[1] === segment.end[1],
    );
  }
});

test("self-loop links bind both ends once and dual loop markers retain both arrowheads", async () => {
  const selfResult = await parse("@startuml\nclass A\nA --> A : self\n@enduml");
  const selfArrow = selfResult.elements.find((e) => e.type === "arrow");
  assert.ok(selfArrow?.startBinding?.elementId);
  assert.equal(
    selfArrow.startBinding.elementId,
    selfArrow.endBinding?.elementId,
  );
  const target = selfResult.elements.find(
    (e) => e.id === selfArrow.startBinding.elementId,
  );
  assert.deepEqual(target?.boundElements, [
    { id: selfArrow.id, type: "arrow" },
  ]);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" data-diagram-type="CLASS">
    <g class="link" data-link-type="aggregation">
      <path d="M50 50 L100 50 L100 80 L50 50" fill="none" stroke="#181818"/>
      <polygon points="50,50 56,46 62,50 56,54" fill="none" stroke="#181818"/>
      <polygon points="50,50 44,44 44,56" fill="none" stroke="#181818"/>
    </g>
  </svg>`;
  const preset = structuredClone(excalidrawPreset);
  preset.mode = "editable";
  const arrow = adapt(svg, preset, geometry).find((e) => e.type === "arrow");
  const heads = [arrow.startArrowhead, arrow.endArrowhead].sort();
  assert.deepEqual(heads, ["diamond_outline", "triangle_outline"]);
});

test("title bands use measured widths, match cluster opacity, respect transparency and head/tail disambiguate", () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" data-diagram-type="CLASS">
    <g class="cluster" data-qualified-name="Pkg" id="c1">
      <rect x="10" y="10" width="260" height="120" fill="#F1F1F1" stroke="#181818"/>
      <text x="20" y="30" font-size="14">WWWWWWWWWW</text>
    </g>
  </svg>`;
  const sequenceSvg = `<svg xmlns="http://www.w3.org/2000/svg" data-diagram-type="SEQUENCE">
    <g class="participant-head" data-entity-uid="p1">
      <rect x="20" y="160" width="60" height="30" fill="#E2E2F0" stroke="#181818"/>
      <text x="30" y="180" font-size="14">Svc</text>
    </g>
    <g class="participant-tail" data-entity-uid="p1">
      <rect x="20" y="260" width="60" height="30" fill="#E2E2F0" stroke="#181818"/>
      <text x="30" y="280" font-size="14">Svc</text>
    </g>
  </svg>`;
  const semanticPreset = renderConfig(
    { ...defaultPreset.style, semantic: true, opacity: 40 },
    1,
    false,
  );
  semanticPreset.mode = "editable";
  const semanticElements = adapt(svg, semanticPreset, geometry);
  const clusterOutline = semanticElements.find(
    (e) =>
      e.type === "rectangle" && e.strokeColor !== "transparent" && e.y < 30,
  );
  const titleText = semanticElements.find((e) => e.text === "WWWWWWWWWW");
  const band = semanticElements.find(
    (e) =>
      e.type === "rectangle" &&
      e.strokeColor === "transparent" &&
      e.roughness === 0,
  );
  assert.ok(band);
  assert.equal(band.opacity, clusterOutline.opacity);
  assert.ok(band.width > titleText.x - band.x + 150);

  const sequenceElements = adapt(sequenceSvg, semanticPreset, geometry);
  const headBox = sequenceElements.find(
    (e) => e.type === "rectangle" && e.y > 200 && e.y < 350,
  );
  const tailBox = sequenceElements.find(
    (e) => e.type === "rectangle" && e.y > 400,
  );
  assert.ok(headBox?.groupIds?.length === 1);
  assert.ok(tailBox?.groupIds?.length === 1);
  assert.notDeepEqual(headBox.groupIds, tailBox.groupIds);

  const transparentPreset = renderConfig(
    { ...defaultPreset.style, semantic: false },
    1,
    true,
  );
  transparentPreset.mode = "editable";
  const transparentElements = adapt(svg, transparentPreset, geometry);
  assert.equal(
    transparentElements.filter(
      (e) => e.type === "rectangle" && e.strokeColor === "transparent",
    ).length,
    0,
  );
});

test("materializeElements preserves zero props, normalizes text, drops dangling refs and orders indices", () => {
  const elements = materializeElements([
    {
      type: "rectangle",
      id: "r1",
      x: 10,
      y: 20,
      width: 100,
      height: 50,
      angle: Math.PI / 2,
      opacity: 0,
      roughness: 0,
      strokeWidth: 0,
    },
    {
      type: "arrow",
      x: 60,
      y: 45,
      points: [
        [0, 0],
        [-20, 30],
      ],
      start: { id: "r1" },
      end: { id: "missing" },
      startArrowhead: null,
      endArrowhead: null,
    },
    {
      type: "text",
      x: 0,
      y: 0,
      text: "line1\r\n\tline2",
      fontSize: 20,
    },
  ]);

  const [rect, arrow, text] = elements;
  assert.equal(rect.opacity, 0);
  assert.equal(rect.roughness, 0);
  assert.equal(rect.strokeWidth, 0);
  assert.equal(arrow.width, 20);
  assert.equal(arrow.height, 30);
  assert.equal(arrow.startBinding?.elementId, rect.id);
  assert.equal(arrow.endBinding, null);
  assert.equal(arrow.endArrowhead, null);
  assert.deepEqual(rect.boundElements, [{ id: arrow.id, type: "arrow" }]);
  assert.equal(text.text, "line1\n        line2");
  assert.equal(text.originalText, text.text);
  assert.equal(text.height, text.lineHeight * 20 * 2);

  const many = materializeElements(
    Array.from({ length: 65 }, () => ({ type: "rectangle", x: 0, y: 0 })),
  );
  assert.equal(many[61].index, "az");
  assert.equal(many[62].index, "b00");
  for (let i = 1; i < many.length; i++)
    assert.ok(many[i - 1].index < many[i].index);

  assert.throws(() => materializeElements([{ type: "unknown", x: 0, y: 0 }]));
});

test("SVG text with tabs and newlines is normalized before measuring width and height", () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">
    <text x="10" y="20" font-size="14">A&#9;B</text>
    <text x="10" y="60" font-size="14">A B</text>
    <text x="10" y="100" font-size="14">Top&#10;Bottom</text>
  </svg>`;
  const preset = structuredClone(excalidrawPreset);
  preset.mode = "editable";
  const [tabbed, spaced, multiline] = materializeElements(
    adapt(svg, preset, geometry),
  );
  assert.equal(tabbed.text, "A        B");
  assert.ok(tabbed.width > spaced.width);
  assert.equal(multiline.text, "Top\nBottom");
  assert.equal(multiline.height, multiline.lineHeight * multiline.fontSize * 2);
});

test("state family groups end pseudo-states and binds transitions to start and end", async () => {
  const source = readFileSync("tests/corpus/state/order.puml", "utf8");
  const result = await parse(source);
  const arrows = result.elements.filter((e) => e.type === "arrow");
  assert.equal(arrows.length, 3);
  for (const arrow of arrows) {
    assert.ok(arrow.startBinding?.elementId);
    assert.ok(arrow.endBinding?.elementId);
  }
  const ellipses = result.elements.filter((e) => e.type === "ellipse");
  assert.ok(ellipses.length >= 3);
  const endGroupCounts = new Map();
  for (const ellipse of ellipses) {
    for (const groupId of ellipse.groupIds)
      endGroupCounts.set(groupId, (endGroupCounts.get(groupId) ?? 0) + 1);
  }
  assert.ok([...endGroupCounts.values()].some((count) => count === 2));
});

test("sequence fragments and activity partitions layer behind arrows and actions", async () => {
  const seq = await parse(
    readFileSync("tests/corpus/sequence/retry.puml", "utf8"),
  );
  const firstArrowIndex = seq.elements.findIndex((e) => e.type === "arrow");
  const firstLifelineIndex = seq.elements.findIndex(
    (e) => e.type === "line" && e.strokeStyle === "dashed",
  );
  const fragmentIndex = seq.elements.findIndex(
    (e) => e.type === "rectangle" && e.opacity < 100 && e.height > 200,
  );
  assert.ok(fragmentIndex >= 0);
  assert.ok(fragmentIndex < firstLifelineIndex);
  assert.ok(fragmentIndex < firstArrowIndex);

  const act = await parse(
    readFileSync("tests/corpus/activity/shipping.puml", "utf8"),
  );
  const partitionIndex = act.elements.findIndex(
    (e) =>
      e.type === "rectangle" &&
      e.backgroundColor === "transparent" &&
      e.strokeColor !== "transparent",
  );
  const firstFilledNodeIndex = act.elements.findIndex(
    (e) => e.type === "rectangle" && e.backgroundColor !== "transparent",
  );
  assert.ok(partitionIndex >= 0);
  assert.ok(firstFilledNodeIndex > partitionIndex);
});

test("family registry isolates rules and falls back cleanly for unknown diagram types", () => {
  assert.equal(resolveFamily("CLASS").id, "CLASS");
  assert.equal(resolveFamily("SEQUENCE").id, "SEQUENCE");
  assert.equal(resolveFamily("STATE").id, "STATE");
  assert.equal(resolveFamily("ACTIVITY").id, "ACTIVITY");
  assert.equal(resolveFamily("DESCRIPTION").id, "DESCRIPTION");
  assert.equal(resolveFamily("UNKNOWN").id, "UNKNOWN");
  assert.equal(resolveFamily(undefined).id, "UNKNOWN");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" data-diagram-type="CLASS">
    <g class="participant-head" data-entity-uid="p1">
      <rect x="20" y="20" width="60" height="30" fill="#E2E2F0" stroke="#181818"/>
    </g>
  </svg>`;
  const preset = structuredClone(excalidrawPreset);
  preset.mode = "editable";
  const [rect] = adapt(svg, preset, geometry);
  assert.equal(rect.groupIds, undefined);
});

test("multiline cluster title band clears top stroke without squaring height", () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" data-diagram-type="CLASS">
    <g class="cluster" id="c1">
      <rect x="10" y="10" width="200" height="140" fill="#F1F1F1" stroke="#181818"/>
      <text x="20" y="18" font-size="14">Line1&#10;Line2&#10;Line3</text>
      <g class="entity" id="e1">
        <rect x="30" y="90" width="60" height="30" fill="#FFFFFF" stroke="#181818"/>
        <text x="40" y="110" font-size="14">Inner</text>
      </g>
    </g>
  </svg>`;
  const preset = structuredClone(excalidrawPreset);
  preset.mode = "editable";
  const elements = adapt(svg, preset, geometry);
  const cluster = elements.find(
    (e) =>
      e.type === "rectangle" && e.strokeColor !== "transparent" && e.y < 30,
  );
  const bands = elements.filter(
    (e) =>
      e.type === "rectangle" &&
      e.strokeColor === "transparent" &&
      e.roughness === 0,
  );
  const multilineText = elements.find((e) => e.text === "Line1\nLine2\nLine3");
  assert.equal(bands.length, 1);
  assert.ok(
    bands[0].y >=
      cluster.y + cluster.strokeWidth + TITLE_BAND_STROKE_CLEARANCE - 1e-6,
  );
  assert.ok(bands[0].height < multilineText.height * 2);
  assert.ok(bands[0].x >= cluster.x + cluster.strokeWidth - 1e-6);
  assert.ok(
    bands[0].x + bands[0].width <=
      cluster.x + cluster.width - cluster.strokeWidth + 1e-6,
  );
});

test("route helpers lengthen short axis stubs and even out curved segment ratios", () => {
  const shortStub = [
    { x: 0, y: 0 },
    { x: 0, y: 10 },
    { x: 50, y: 60 },
    { x: 50, y: 160 },
  ];
  const lengthened = lengthenRouteEnds(shortStub, 30);
  assert.deepEqual(lengthened[0], shortStub[0]);
  assert.deepEqual(lengthened.at(-1), shortStub.at(-1));
  assert.ok(lengthened[1].y >= 30);

  const perpendicularBar = [
    { x: 0, y: 0 },
    { x: 0, y: 10 },
    { x: 100, y: 10 },
    { x: 100, y: 100 },
  ];
  assert.deepEqual(lengthenRouteEnds(perpendicularBar, 30), perpendicularBar);

  const uneven = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 100 },
  ];
  const evened = evenOutRoute(uneven, 3);
  assert.ok(evened.length > uneven.length);
  assert.deepEqual(evened[0], uneven[0]);
  assert.deepEqual(evened.at(-1), uneven.at(-1));
  for (let i = 1; i < evened.length - 1; i++) {
    const prev = Math.hypot(
      evened[i].x - evened[i - 1].x,
      evened[i].y - evened[i - 1].y,
    );
    const next = Math.hypot(
      evened[i + 1].x - evened[i].x,
      evened[i + 1].y - evened[i].y,
    );
    assert.ok(Math.max(prev, next) <= 3 * Math.min(prev, next) + 1e-6);
  }

  const unchanged = [
    { x: 0, y: 0 },
    { x: 50, y: 0 },
  ];
  assert.deepEqual(lengthenRouteEnds(unchanged), unchanged);
  assert.deepEqual(evenOutRoute(unchanged), unchanged);
});
