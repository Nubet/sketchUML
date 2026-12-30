import assert from "node:assert/strict";
import test from "node:test";
import { createCanvas } from "@napi-rs/canvas";
import { DOMParser } from "linkedom";
import { adapt } from "../src/geometry/svg.ts";
import { materializeElements } from "../src/elements/excalidraw.ts";
import { excalidrawPreset } from "../src/config.ts";

test("arrows bind to target shapes even when links precede entities in SVG", () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" data-diagram-type="CLASS">
    <g class="link" data-entity-1="a" data-entity-2="b">
      <path d="M40 40 L180 110" fill="none" stroke="#181818"/>
    </g>
    <g class="entity" id="a"><rect x="10" y="10" width="60" height="30" fill="#F1F1F1"/></g>
    <g class="entity" id="b"><rect x="150" y="110" width="60" height="30" fill="#F1F1F1"/></g>
  </svg>`;
  const preset = structuredClone(excalidrawPreset);
  preset.mode = "editable";
  const elements = materializeElements(
    adapt(svg, preset, {
      parseSvg: (value) =>
        new DOMParser().parseFromString(value, "image/svg+xml"),
      measure: createCanvas(1, 1).getContext("2d"),
    }),
  );
  const arrow = elements.find((element) => element.type === "arrow");
  assert.ok(arrow?.startBinding?.elementId);
  assert.ok(arrow?.endBinding?.elementId);
  assert.notEqual(arrow.startBinding.elementId, arrow.endBinding.elementId);
  for (const binding of [arrow.startBinding, arrow.endBinding]) {
    assert.ok(
      elements.some(
        (element) =>
          element.id === binding.elementId && element.type === "rectangle",
      ),
    );
  }
});
