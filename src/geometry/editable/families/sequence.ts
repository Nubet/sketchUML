import type { FamilyRule } from "../types.ts";
import { defaultOwnerKey } from "./default.ts";

export const sequenceFamily: FamilyRule = {
  id: "SEQUENCE",
  classifyOwner: (node) => node.closest(".participant-head,.participant-tail"),
  ownerKey: defaultOwnerKey,
  isBindableEntity: () => false,
  findCluster: () => null,
  isContainerFrame: (entry, owner) =>
    !owner && entry.node.matches('svg > g > rect[fill="none"]'),
  isLifeline: (entry) => entry.node.closest(".participant-lifeline") !== null,
  findEdge: (node) => node.closest(".message"),
  isBindableEdge: () => false,
  isTitleText: () => false,
};
