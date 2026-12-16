"use client";
import { useState } from "react";
import { looks, schemes } from "../../../src/visual";
import { Snippet } from "./Shell";
import catalog from "../../../docs/diagram-sources.json";
const sources: Record<string, string> = catalog;
export default function Gallery({ kind }: { kind: string }) {
  const options =
    kind === "visual"
      ? Object.keys(looks)
      : kind === "scheme"
        ? schemes
        : Object.keys(sources).filter((id) => !id.endsWith("-detail"));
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
      {kind === "family" && (
        <a href={"/docs/" + selected}>View source and open in editor →</a>
      )}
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
