"use client";
import { useState } from "react";
import { looks, schemes } from "../../../src/visual";
import { Snippet } from "./Shell";
const sources: Record<string, string> = {
  sequence: "examples/sequence/source",
  class: "tests/corpus/class/checkout",
  activity: "tests/corpus/activity/orders",
  state: "tests/corpus/state/order",
  component: "tests/corpus/component/layers",
  deployment: "tests/corpus/deployment/cluster",
  object: "tests/corpus/object/user",
  "use-case": "tests/corpus/use-case/library",
};
export default function Gallery({ kind }: { kind: string }) {
  const options =
    kind === "visual"
      ? Object.keys(looks)
      : kind === "scheme"
        ? schemes
        : Object.keys(sources);
  const [selected, select] = useState<string>(options[0]);
  const source = kind === "family" ? sources[selected] : "docs/orders";
  const flags =
    kind === "family"
      ? ""
      : kind === "visual"
        ? " --visual " + selected
        : " --visual soft --scheme " + selected;
  const url =
    "/diagrams/" + (kind === "scheme" ? "palette-" : "") + selected + ".png";
  return (
    <div className="diagram-gallery" data-gallery={kind}>
      <div role="group" aria-label={"Choose " + kind}>
        {options.map((option) => (
          <button
            key={option}
            aria-pressed={option === selected}
            onClick={() => select(option)}
          >
            {option}
          </button>
        ))}
      </div>
      <a href={url} target="_blank" rel="noreferrer">
        <img
          src={url}
          alt={
            kind === "family"
              ? selected + " diagram"
              : "Customer, Orders API, order store and payment provider with " +
                selected +
                " " +
                kind
          }
        />
      </a>
      <Snippet>
        <code>
          {"npm run render:diagram -- " +
            source +
            ".puml --output diagram.png" +
            flags}
        </code>
      </Snippet>
    </div>
  );
}
