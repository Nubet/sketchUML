import type { FamilyRule } from "../types.ts";

export const activityFamily: FamilyRule = {
  id: "ACTIVITY",
  classifyOwner: () => null,
  ownerKey: () => undefined,
  isBindableEntity: () => false,
  findCluster: () => null,
  isContainerFrame: (entry, owner) =>
    !owner && entry.node.matches('svg > g > rect[fill="none"]'),
  isLifeline: () => false,
  findEdge: () => null,
  isBindableEdge: () => false,
  isTitleText: () => false,
};
