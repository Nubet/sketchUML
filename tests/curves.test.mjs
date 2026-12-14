import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { openRenderer } from "../src/excalidraw/browser.mjs";
import { presets, renderConfig } from "../src/styles.ts";

let renderer;
before(async () => {
  renderer = await openRenderer();
});
after(() => renderer.close());
const route = "M10 10 C40 10 70 40 70 70 C70 100 40 130 10 130";
const input = (body, style = presets[2].style) => ({
  svg:
    '<svg xmlns="http://www.w3.org/2000/svg"><g class="link">' +
    body +
    '</g><text x="150" y="12">Link</text></svg>',
  preset: renderConfig(style, 2, false),
});
const shaft = (d, dashed = false) =>
  '<path fill="none" ' +
  (dashed ? 'stroke-dasharray="7,7" ' : "") +
  'd="' +
  d +
  '"/>';
test("only Cartoonist uses continuous passes on smooth cubic links", async () => {
  for (const dashed of [false, true])
    for (const { style } of presets) {
      const args = input(
        shaft(route, dashed) +
          '<polygon points="5,130 14,126 10,130 14,134 5,130"/>',
        style,
      );
      const [line, head] = await renderer.prepareScene(args);
      assert.equal(line.roundness?.type, style.roughness === 2 ? 2 : undefined);
      assert.equal(line.roughness, style.roughness);
      assert.equal(line.strokeStyle, dashed ? "dashed" : "solid");
      assert.equal(head.strokeStyle, "solid");
      assert.equal(head.roundness, null);
      assert.deepEqual([line.x, line.y], [17.5, 17.5]);
      assert.deepEqual(
        [line.x + line.points.at(-1)[0], line.y + line.points.at(-1)[1]],
        [head.x + head.points[1][0], head.y + head.points[1][1]],
      );
      if (style.roughness === 2) {
        const { svg } = await renderer.render(args);
        const path = svg.match(/<path d="([^"]+)"[^>]*>/)[0];
        assert.equal((path.match(/M/g) ?? []).length, dashed ? 1 : 2);
        assert.equal(path.includes("stroke-dasharray"), dashed);
      }
    }
});
test("orthogonal, mixed, collinear, compound and closed paths stay sharp", async () => {
  for (const d of [
    "M0 0 H50 V100",
    "M0 0 C0 20 0 40 0 60 C20 60 40 60 60 60",
    "M0 0 C0 20 0 40 0 60 C0 80 0 100 0 120",
    route + " L90 90",
    route + " Z",
    route + " M0 0 L40 40",
    route + " C40 130 80 130 110 130",
  ]) {
    const lines = await renderer.prepareScene(input(shaft(d)));
    assert.ok(lines.some((e) => e.points));
    assert.ok(
      lines.filter((e) => e.points).every((e) => e.roundness === null),
      d,
    );
  }
  const symbol = await renderer.prepareScene({
    ...input(shaft(route)),
    svg: input(shaft(route)).svg.replace('class="link"', 'class="entity"'),
  });
  assert.equal(symbol[0].roundness, null);
});
