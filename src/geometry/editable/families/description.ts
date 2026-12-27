import { isActorEntity } from "../binding.ts";
import type { FamilyRule } from "../types.ts";
import {
  defaultOwnerKey,
  isClusterFrame,
  isDirectClusterTitle,
} from "./default.ts";

const findCluster = (node: SVGElement) => node.closest(".cluster");

export const descriptionFamily: FamilyRule = {
  id: "DESCRIPTION",
  classifyOwner: (node) => node.closest(".entity"),
  ownerKey: defaultOwnerKey,
  isBindableEntity: (owner) =>
    owner.matches(".entity") && !isActorEntity(owner),
  findCluster,
  isContainerFrame: (entry, owner) => isClusterFrame(entry, owner, findCluster),
  isLifeline: () => false,
  findEdge: (node) => node.closest(".link"),
  isBindableEdge: (edge) => edge.matches(".link"),
  isTitleText: isDirectClusterTitle,
};
