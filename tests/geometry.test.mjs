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

const absolute = (line) =>
  line.points.map(([x, y]) => [line.x + x, line.y + y]);

test("customer routes leave different torso positions and reach distinct use cases", async () => {
  const elements = await renderer.prepareScene({ svg: fixture("portal") });
  const head = elements.find(
    (e) => e.type === "ellipse" && e.width < 40 && e.y < 100,
  );
  const x = head.x + head.width / 2;
  const torso = elements.find(
    (e) => e.x === x && e.points?.length === 2 && e.points[1][0] === 0,
  );
  const routes = elements
    .filter((e) => e.x === x && e.points?.length > 2)
    .map(absolute);
  assert.equal(routes.length, 2);
  const targets = new Set();
  for (const route of routes) {
    const [[ax, ay], [bx, by]] = route;
    near(ax, torso.x);
    assert.ok(ay > torso.y && ay < absolute(torso)[1][1]);
    assert.ok(bx > ax);
    near(ay, by);
    const [tx, ty] = route.at(-1);
    const target = elements.find(
      (e) =>
        e.type === "ellipse" &&
        Math.abs(
          Math.hypot(
            ((tx - e.x) * 2) / e.width - 1,
            ((ty - e.y) * 2) / e.height - 1,
          ) - 1,
        ) < 0.002,
    );
    assert.ok(target);
    targets.add(target);
  }
  assert.equal(targets.size, 2);
  assert.ok(
    Math.abs(routes[0][0][1] - routes[1][0][1]) > preset.appearance.stroke * 3,
  );
});

test("sequence shaft, direction and filled/open heads follow PlantUML independently", async () => {
  const svg = readFileSync("tests/fixtures/messages.svg", "utf8");
  const elements = await renderer.prepareScene({ svg });
  const lines = elements.filter((e) => e.points);
  const lifelines = lines.filter(
    (e) => e.points[1][0] === 0 && e.strokeStyle === "dashed",
  );
  const shafts = lines.filter(
    (e) => e.points.length === 2 && Math.abs(e.points[1][1]) < 0.01,
  );
  assert.equal(shafts.length, 4);
  assert.deepEqual(
    shafts.map((s) => s.strokeStyle),
    ["solid", "solid", "dashed", "dashed"],
  );
  shafts.forEach((shaft, i) => {
    const right = i < 2;
    const target = lifelines[right ? 1 : 0].x;
    const ends = absolute(shaft);
    const heads = lines.filter(
      (e) =>
        e !== shaft &&
        Math.abs(e.x - target) < 0.01 &&
        Math.abs(e.y - shaft.y) < 0.01,
    );
    const end = ends[right ? 1 : 0][0];
    if (i % 2 === 0) {
      assert.equal(heads.length, 1);
      const [triangle] = heads;
      assert.equal(triangle.backgroundColor, preset.appearance.ink);
      assert.equal(triangle.points.length, 4);
      assert.deepEqual(triangle.points.at(-1), [0, 0]);
      near(absolute(triangle)[1][0], end);
      assert.ok(right ? end < target : end > target);
    } else {
      near(end, target);
      assert.equal(heads.length, 2);
      assert.ok(heads[0].points[1][1] * heads[1].points[1][1] < 0);
      for (const wing of heads) {
        assert.equal(wing.backgroundColor, "transparent");
        assert.equal(wing.strokeStyle, "solid");
        near(
          Math.abs(wing.points[1][0]),
          preset.appearance.markers.open.length,
        );
        assert.ok(right ? wing.points[1][0] < 0 : wing.points[1][0] > 0);
      }
    }
  });
});

test("nested sequence fragments retain their tabs and enclose their guards", async () => {
  const elements = await renderer.prepareScene({ svg: fixture("checkout") });
  const frames = elements.filter(
    (e) => e.type === "rectangle" && e.backgroundColor === "transparent",
  );
  const [outer, inner] = frames;
  const inside = (a, b) =>
    a.x >= b.x &&
    a.y >= b.y &&
    a.x + (a.width ?? 0) <= b.x + b.width &&
    a.y + (a.height ?? 0) <= b.y + b.height;
  assert.ok(inside(inner, outer));
  for (const [frame, tab, guard] of [
    [outer, "alt", "[Reservation successful]"],
    [inner, "opt", "[Payment declined]"],
  ]) {
    const outline = elements.find(
      (e) => e.points?.length === 6 && e.x === frame.x && e.y === frame.y,
    );
    assert.ok(outline);
    const caption = elements.find((e) => e.text === tab);
    const condition = elements.find((e) => e.text === guard);
    assert.ok(inside(caption, frame) && inside(condition, frame));
    assert.ok(
      caption.x < absolute(outline)[1][0] &&
        condition.x > absolute(outline)[1][0],
    );
  }
});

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
