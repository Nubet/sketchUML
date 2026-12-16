import { DOMParser } from "linkedom";
export function semantics(svg) {
  const document = new DOMParser().parseFromString(svg, "image/svg+xml");
  return {
    labels: Array.from(document.querySelectorAll("text"))
      .filter(
        (node) =>
          !(
            node.getAttribute("font-family") === "monospace" &&
            /^[CAIE]$/.test(node.textContent ?? "") &&
            node.closest(".entity")?.querySelector("circle,ellipse")
          ),
      )
      .map((node) => (node.textContent ?? "").replaceAll("\u00a0", " "))
      .sort(),
    entities: document.querySelectorAll(".entity").length,
    relations: document.querySelectorAll(".link").length,
    messages: document.querySelectorAll(".message").length,
    lifelines: document.querySelectorAll(".participant-lifeline").length,
  };
}
