import type { Diagnostic } from "../diagnostics.ts";
import type { ElementOverrides } from "./overrides.ts";

export interface TextLabelMetadata {
  id: string;
  text: string;
  color: string;
  fontSize: number;
  baseFontSize: number;
  baseColor: string;
}

interface TextCandidate {
  type?: string;
  text?: string;
  strokeColor?: string;
  fontSize?: number;
  customData?: {
    elementKey?: string;
    baseFontSize?: number;
    baseColor?: string;
  };
}

export function collectMetadata(
  elements: readonly TextCandidate[],
  overrides?: ElementOverrides,
): { labels: TextLabelMetadata[]; warnings: Diagnostic[] } {
  const labels: TextLabelMetadata[] = [];
  for (const element of elements) {
    if (element.type !== "text" || !element.customData?.elementKey) continue;
    labels.push({
      id: element.customData.elementKey,
      text: element.text ?? "",
      color: element.strokeColor ?? "#1e1e1e",
      fontSize: element.fontSize ?? 20,
      baseFontSize: element.customData.baseFontSize ?? element.fontSize ?? 20,
      baseColor:
        element.customData.baseColor ?? element.strokeColor ?? "#1e1e1e",
    });
  }

  const labelIds = new Set(labels.map((label) => label.id));
  const warnings: Diagnostic[] = Object.keys(overrides?.elements ?? {})
    .filter((id) => !labelIds.has(id))
    .map((id) => ({
      code: "UNMATCHED_OVERRIDE",
      severity: "warning",
      message: "Unmatched text override: " + id,
      elementId: id,
    }));

  if (elements.length === 0)
    warnings.push({
      code: "EMPTY_DIAGRAM",
      severity: "warning",
      message: "Diagram has no visible elements.",
    });

  return { labels, warnings };
}
