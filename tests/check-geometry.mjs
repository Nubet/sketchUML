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
  const {
    type,
    labels,
    output,
    controls,
    rounded,
    loops,
    headers,
    actorRoutes,
  } = await page.evaluate(
    ([svg, vector]) => {
      const parse = (s) => new DOMParser().parseFromString(s, "image/svg+xml");
      const doc = parse(svg);
      const actors = new Set(
        Array.from(doc.querySelectorAll(".entity"))
          .filter(
            (entity) =>
              entity.querySelector("ellipse") &&
              Array.from(entity.querySelectorAll("path")).some(
                (path) =>
                  (path.getAttribute("d").match(/M/gi) ?? []).length === 4,
              ),
          )
          .map((entity) => entity.id),
      );
      const texts = (d) =>
        Array.from(d.querySelectorAll("text"), (t) =>
          t.textContent.replaceAll("\u00a0", " ").trim(),
        )
          .filter(Boolean)
          .sort();
      return {
        actorRoutes: Array.from(doc.querySelectorAll(".link"))
          .filter((group) =>
            ["data-entity-1", "data-entity-2"].some((key) =>
              actors.has(group.getAttribute(key)),
            ),
          )
          .flatMap((group) =>
            Array.from(group.querySelectorAll("path"), (path) => {
              let matrix = new DOMMatrix();
              for (
                let node = path;
                node instanceof SVGElement;
                node = node.parentElement
              ) {
                const local = node.transform?.baseVal.consolidate()?.matrix;
                if (local) matrix = new DOMMatrix(local).multiply(matrix);
              }
              const ends = [0, path.getTotalLength()].map((length) =>
                path.getPointAtLength(length),
              );
              const marked = new Set(
                Array.from(group.querySelectorAll("polygon"), (polygon) => {
                  const tip = polygon.points.getItem(0);
                  const gap = (p) => Math.hypot(p.x - tip.x, p.y - tip.y);
                  return gap(ends[0]) < gap(ends[1]) ? 0 : 1;
                }),
              );
              // Marker proportions intentionally alter the covered shaft end;
              // unmarked ends must retain the exact source position.
              return ends.map((end, index) => {
                if (marked.has(index)) return null;
                const point = matrix.transformPoint(end);
                return [point.x, point.y];
              });
            }),
          ),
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
        rounded: Array.from(doc.querySelectorAll("rect[rx]")).filter(
          (node) => Number(node.getAttribute("rx")) >= 10,
        ).length,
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
  if (family === "use-case")
    assert.ok(actorRoutes.length, "Actor routes must be checked");
  for (const ends of actorRoutes) {
    assert.ok(ends.some(Boolean), "Actor route requires an unmarked endpoint");
    assert.ok(
      scene.some(
        (e) =>
          e.points &&
          ends.every(
            (point, index) =>
              !point ||
              (close(
                e.x + e.points[index === 0 ? 0 : e.points.length - 1][0],
                point[0],
              ) &&
                close(
                  e.y + e.points[index === 0 ? 0 : e.points.length - 1][1],
                  point[1],
                )),
          ),
      ),
      "Actor route endpoints differ from PlantUML",
    );
  }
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
