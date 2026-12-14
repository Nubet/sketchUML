import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openRenderer } from "../src/excalidraw/browser.mjs";
import { excalidrawPreset as preset } from "../src/config.ts";

let renderer;
before(async () => {
  renderer = await openRenderer();
});
after(() => renderer?.close());
const fixture = (name) =>
  readFileSync("examples/" + name + "/original.svg", "utf8");
const scene = (body, scale = 1) =>
  renderer.prepareScene({
    svg: '<svg xmlns="http://www.w3.org/2000/svg">' + body + "</svg>",
    preset: { ...preset, layout: { ...preset.layout, scale } },
  });
const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 0.01, actual + " vs " + expected);

test("nested transforms, arcs, relative Béziers, separate closed subpaths and rotation", async () => {
  const [curve, box, circle, caption] = await scene(
    '<g transform="translate(30 40)"><g transform="scale(2)"><path d="m1 2 q 2 12 10 0 t 10 0 a 4 4 0 0 1 8 0 m10 0 h4 v3 z"/><circle cx="5" cy="5" r="3"/><text transform="rotate(45)" y="8">A</text></g></g>',
  );
  near(curve.x, 32);
  near(curve.y, 44);
  assert.ok(curve.points.length > 8);
  near(curve.points.at(-1)[0], 56);
  near(box.x, 108);
  assert.deepEqual(box.points.at(-1), [0, 0]);
  near(circle.width, 12);
  near(caption.angle, Math.PI / 4);
});

test("actor association touches the torso and ellipse", async () => {
  const elements = await renderer.prepareScene({ svg: fixture("use-case") });
  const head = elements.find((e) => e.type === "ellipse" && e.width < 40);
  const target = elements.find((e) => e.type === "ellipse" && e.width > 100);
  const link = elements.find(
    (e) => e.points?.length === 3 && e.x < target.x && e.points.at(-1)[0] > 100,
  );
  near(link.x, head.x + head.width / 2);
  near(link.x + link.points.at(-1)[0], target.x);
  assert.ok(elements.some((e) => e.strokeStyle === "dashed"));
});

test("marker dimensions and font size stay fixed across layout scales", async () => {
  for (const scale of [1.25, 2.25]) {
    const elements = await renderer.prepareScene({
      svg: fixture("fulfillment"),
      preset: { ...preset, layout: { ...preset.layout, scale } },
    });
    const diamonds = elements.filter(
      (e) =>
        e.points?.length === 5 &&
        e.roughness === preset.appearance.markerRoughness,
    );
    assert.deepEqual(
      diamonds.map((e) => e.backgroundColor),
      ["#1e1e1e", "#ffffff"],
    );
    for (const diamond of diamonds) near(Math.hypot(...diamond.points[2]), 22);
    const triangles = elements.filter(
      (e) => e.points?.length === 4 && e.backgroundColor === "#ffffff",
    );
    assert.equal(triangles.length, 2);
    for (const triangle of triangles)
      near(Math.hypot(...triangle.points[1]), Math.hypot(19, 8));
    assert.equal(elements.find((e) => e.text === "PurchaseOrder").fontSize, 20);
    assert.equal(elements.filter((e) => e.strokeStyle === "dashed").length, 2);
  }
});

test("guard clears the activation bar and repeated labels separate", async () => {
  const elements = await renderer.prepareScene({ svg: fixture("checkout") });
  const guard = elements.find((e) => e.text === "[Item unavailable]");
  const bar = elements.find(
    (e) => e.backgroundColor === preset.appearance.activation && e.height > 300,
  );
  assert.ok(guard.x > bar.x + bar.width);
  const request = elements.find(
    (e) =>
      e.points?.length === 4 && e.backgroundColor === preset.appearance.ink,
  );
  near(request.x, bar.x);
  const [first, second] = await scene(
    '<text x="10" y="12">Pay</text><text x="12" y="12">Pay</text>',
  );
  assert.ok(Math.abs(first.x - second.x) > 25);
});

test("multiplicity is clear of the diagonal composition shaft", async () => {
  const elements = await renderer.prepareScene({ svg: fixture("fulfillment") });
  const label = elements.find((e) => e.text === "1..*");
  const diamond = elements.find(
    (e) =>
      e.points?.length === 5 && e.backgroundColor === preset.appearance.ink,
  );
  const edge = elements.find(
    (e) => e.points && Math.abs(e.x - diamond.x - diamond.points[2][0]) < 0.01,
  );
  const [dx, dy] = edge.points.at(-1);
  assert.ok(label.x + 24 < edge.x + ((label.y - edge.y) * dx) / dy);
});

test("same input produces identical vector and raster output", async () => {
  const input = { svg: fixture("portal") };
  const first = await renderer.render(input);
  const second = await renderer.render(input);
  assert.ok(first.svg === second.svg && first.png === second.png);
});
