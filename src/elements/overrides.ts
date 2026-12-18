export type TextOverride = { color?: string; fontSize?: number };
export type ElementOverrides = {
  version: 1;
  elements: Record<string, TextOverride>;
};
export function validateOverrides(
  value: unknown,
): asserts value is ElementOverrides {
  const v = value as ElementOverrides;
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    v.version !== 1 ||
    !v.elements ||
    typeof v.elements !== "object" ||
    Array.isArray(v.elements) ||
    Object.keys(v).some((k) => !["version", "elements"].includes(k))
  )
    throw Error("Expected overrides {version:1,elements:{...}}");
  if (Object.keys(v.elements).length > 1500)
    throw Error("Too many element overrides");
  for (const [id, patch] of Object.entries(v.elements)) {
    if (
      !id ||
      !patch ||
      typeof patch !== "object" ||
      Array.isArray(patch) ||
      Object.keys(patch).some((k) => !["color", "fontSize"].includes(k))
    )
      throw Error("Invalid text override: " + id);
    if (patch.color !== undefined && !/^#[a-f0-9]{6}$/i.test(patch.color))
      throw Error("Text color must be a six-digit hex value");
    if (
      patch.fontSize !== undefined &&
      (!Number.isInteger(patch.fontSize) ||
        patch.fontSize < 8 ||
        patch.fontSize > 96)
    )
      throw Error("Text size must be an integer from 8 to 96");
  }
}
export function labelIdentity(node: Element, occurrences: Map<string, number>) {
  const owner = node.closest(".entity,.participant,.cluster,.link,.message");
  const kind = owner?.matches(".link,.message")
    ? "relation"
    : owner
      ? "entity"
      : "diagram";
  const key =
    owner?.getAttribute("data-entity-uid") ||
    owner?.getAttribute("id") ||
    owner?.getAttribute("data-qualified-name") ||
    "label";
  const base =
    kind + ":" + key + ":" + encodeURIComponent(node.textContent ?? "");
  const n = occurrences.get(base) ?? 0;
  occurrences.set(base, n + 1);
  return base + ":" + n;
}
