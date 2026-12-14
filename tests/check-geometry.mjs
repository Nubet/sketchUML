import assert from "node:assert/strict";
const types = {
  activity: "ACTIVITY",
  class: "CLASS",
  object: "CLASS",
  state: "STATE",
  sequence: "SEQUENCE",
  deployment: "DESCRIPTION",
  component: "DESCRIPTION",
  "use-case": "DESCRIPTION",
};
export async function checkGeometry(page, svg, scene, vector, family) {
  const { type, labels, output } = await page.evaluate(
    ([svg, vector]) => {
      const parse = (s) => new DOMParser().parseFromString(s, "image/svg+xml");
      const doc = parse(svg);
      const texts = (d) =>
        Array.from(d.querySelectorAll("text"), (t) =>
          t.textContent.replaceAll("\u00a0", " ").trim(),
        )
          .filter(Boolean)
          .sort();
      return {
        type: doc.documentElement.getAttribute("data-diagram-type"),
        labels: texts(doc),
        output: texts(parse(vector)),
      };
    },
    [svg, vector],
  );
  assert.equal(type, types[family]);
  assert.ok(labels.length);
  assert.deepEqual(output, labels);
  assert.ok(scene.some((e) => e.type !== "text"));
  for (const e of scene) {
    assert.ok([e.x, e.y].every(Number.isFinite));
    if (e.points)
      assert.ok(e.points.length >= 2 && e.points.flat().every(Number.isFinite));
    else if (e.type !== "text") assert.ok(e.width > 0 && e.height > 0);
  }
}
