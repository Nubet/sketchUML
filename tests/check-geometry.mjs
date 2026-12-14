import assert from "node:assert/strict";
import { excalidrawPreset } from "../src/config.ts";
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
  const { type, labels, output, controls, rounded, loops, headers } =
    await page.evaluate(
      ([svg, vector]) => {
        const parse = (s) =>
          new DOMParser().parseFromString(s, "image/svg+xml");
        const doc = parse(svg);
        const texts = (d) =>
          Array.from(d.querySelectorAll("text"), (t) =>
            t.textContent.replaceAll("\u00a0", " ").trim(),
          )
            .filter(Boolean)
            .sort();
        return {
          headers: Array.from(
            doc.querySelectorAll(".participant-head rect"),
            (rect) => {
              const label = rect.parentElement.querySelector("text");
              return {
                text: label?.textContent,
                box: ["x", "y", "width", "height"].map((k) =>
                  Number(rect.getAttribute(k)),
                ),
              };
            },
          ),
          controls: Array.from(
            doc.querySelectorAll('ellipse[fill="#222"],rect[fill="#555"]'),
            (node) => {
              const n = (k) => Number(node.getAttribute(k));
              return node.matches("ellipse")
                ? [
                    "ellipse",
                    n("cx") - n("rx"),
                    n("cy") - n("ry"),
                    2 * n("rx"),
                    2 * n("ry"),
                  ]
                : ["rectangle", n("x"), n("y"), n("width"), n("height")];
            },
          ),
          rounded: doc.querySelectorAll('rect[rx="12.5"]').length,
          loops: Array.from(doc.querySelectorAll(".message"))
            .filter(
              (g) =>
                g.getAttribute("data-entity-1") ===
                g.getAttribute("data-entity-2"),
            )
            .map((g) =>
              Array.from(g.querySelectorAll("line"), (l) => [
                l.x1.baseVal.value,
                l.y1.baseVal.value,
                l.x2.baseVal.value,
                l.y2.baseVal.value,
              ]),
            ),
          type: doc.documentElement.getAttribute("data-diagram-type"),
          labels: texts(doc),
          output: texts(parse(vector)),
        };
      },
      [svg, vector],
    );
  assert.equal(type, types[family]);
  const scale = excalidrawPreset.layout.scale;
  for (const { text, box } of headers) {
    const [x, y, w, h] = box.map((n) => n * scale);
    assert.ok(
      scene.some(
        (e) =>
          e.type === "text" &&
          e.text === text &&
          e.x >= x &&
          e.x < x + w &&
          e.y >= y &&
          e.y < y + h,
      ),
      "Misplaced participant " + text,
    );
  }
  const close = (a, b) => Math.abs(a - b * scale) < 0.01;
  for (const [kind, x, y, w, h] of controls) {
    assert.ok(
      scene.some(
        (e) =>
          e.type === kind &&
          e.backgroundColor === excalidrawPreset.appearance.ink &&
          close(e.x, x) &&
          close(e.y, y) &&
          close(e.width, w) &&
          close(e.height, h),
      ),
      "Missing filled control node",
    );
  }
  assert.equal(
    scene.filter((e) => e.type === "rectangle" && e.roundness).length,
    rounded,
  );
  for (const loop of loops) {
    for (const [x, y, right, bottom] of loop.slice(0, 2)) {
      assert.ok(
        scene.some(
          (e) =>
            e.points?.length === 2 &&
            close(e.x, x) &&
            close(e.y, y) &&
            close(e.x + e.points[1][0], right) &&
            close(e.y + e.points[1][1], bottom),
        ),
        "Broken self-call route",
      );
    }
  }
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
