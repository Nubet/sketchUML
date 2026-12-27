import { isActorEntity } from "../binding.ts";
import type { FamilyRule, OrderedEntry, TextEntry } from "../types.ts";

export function defaultOwnerKey(owner: Element): string | undefined {
  const id = owner.getAttribute("id");
  if (id) return id;
  const uid = owner.getAttribute("data-entity-uid");
  if (!uid) return undefined;
  if (owner.matches(".participant-tail")) return `${uid}-tail`;
  if (owner.matches(".participant-head")) return `${uid}-head`;
  return uid;
}

export function isDirectClusterTitle(
  entry: TextEntry,
  cluster: Element,
): boolean {
  return (
    entry.node.closest(".entity") === null &&
    entry.node.closest(".cluster") === cluster
  );
}

export function isClusterFrame(
  entry: OrderedEntry,
  owner: Element | null,
  findCluster: (node: SVGElement) => Element | null,
): boolean {
  return !owner && findCluster(entry.node) !== null;
}

export const defaultFamily: FamilyRule = {
  id: "UNKNOWN",
  classifyOwner: (node) =>
    node.closest(".entity,.participant-head,.participant-tail"),
  ownerKey: defaultOwnerKey,
  isBindableEntity: (owner) =>
    owner.matches(".entity") && !isActorEntity(owner),
  findCluster: (node) => node.closest(".cluster"),
  isContainerFrame: (entry, owner) =>
    isClusterFrame(entry, owner, (node) => node.closest(".cluster")),
  isLifeline: (entry) => entry.node.closest(".participant-lifeline") !== null,
  findEdge: (node) => node.closest(".link,.message"),
  isBindableEdge: (edge) => edge.matches(".link"),
  isTitleText: isDirectClusterTitle,
};
