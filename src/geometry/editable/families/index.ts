import type { DiagramFamily, FamilyRule } from "../types.ts";
import { activityFamily } from "./activity.ts";
import { classFamily } from "./class.ts";
import { defaultFamily } from "./default.ts";
import { descriptionFamily } from "./description.ts";
import { sequenceFamily } from "./sequence.ts";
import { stateFamily } from "./state.ts";

const FAMILIES: Partial<Record<DiagramFamily, FamilyRule>> = {
  CLASS: classFamily,
  SEQUENCE: sequenceFamily,
  STATE: stateFamily,
  ACTIVITY: activityFamily,
  DESCRIPTION: descriptionFamily,
};

export function resolveFamily(
  diagramType: string | null | undefined,
): FamilyRule {
  if (!diagramType || !Object.hasOwn(FAMILIES, diagramType))
    return defaultFamily;
  return FAMILIES[diagramType as DiagramFamily] ?? defaultFamily;
}
