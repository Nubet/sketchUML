import type { GeometryElement } from "../../elements/geometry.ts";
import type { RenderConfig } from "../../config.ts";
import { createUniquePrefix } from "../../elements/excalidraw.ts";
import { buildEdgeElements, groupEdges } from "./arrows.ts";
import { collectBindableTargets, stripDanglingBindings } from "./binding.ts";
import { resolveFamily } from "./families/index.ts";
import { assembleLayers, createLayerBuckets } from "./layers.ts";
import { buildTitleBand, recordClusterMeta } from "./title-band.ts";
import type { ClusterMeta, OrderedEntry, TextEntry } from "./types.ts";

export type { OrderedEntry, TextEntry };

function detectDiagramType(
  ordered: OrderedEntry[],
  textEntries: TextEntry[],
): string | null {
  const sample = ordered[0]?.node ?? textEntries[0]?.node;
  return sample?.ownerDocument?.documentElement?.getAttribute(
    "data-diagram-type",
  );
}

export function toEditableElements(
  ordered: OrderedEntry[],
  textEntries: TextEntry[],
  preset: RenderConfig,
): GeometryElement[] {
  const family = resolveFamily(detectDiagramType(ordered, textEntries));
  const groupPrefix = createUniquePrefix();
  const ownerGroups = new Map<string, string>();
  const clusterMeta = new Map<Element, ClusterMeta>();
  const buckets = createLayerBuckets();

  const registerGroup = (owner: Element): string | undefined => {
    const key = family.ownerKey(owner);
    if (!key) return undefined;
    let groupId = ownerGroups.get(key);
    if (!groupId) {
      groupId = `group-${groupPrefix}-${key}`;
      ownerGroups.set(key, groupId);
    }
    return groupId;
  };

  const bindableTargets = collectBindableTargets(ordered, family);
  const emittedBindableIds = new Set(
    Array.from(bindableTargets.values(), (value) => value.id),
  );
  const assignedShapeIds = new Set<string>();
  const edgeGroups = groupEdges(ordered, (node) => family.findEdge(node));
  const handledEdges = new Set<Element>();

  for (const entry of ordered) {
    const owner = family.classifyOwner(entry.node);
    const cluster = !owner ? family.findCluster(entry.node) : null;
    if (cluster) recordClusterMeta(clusterMeta, cluster, entry);

    const edge = entry.stroke ? family.findEdge(entry.node) : null;
    if (edge) {
      if (handledEdges.has(edge)) continue;
      handledEdges.add(edge);
      const group = edgeGroups.get(edge)!;
      buckets.arrows.push(
        ...buildEdgeElements(
          group,
          preset,
          family.isBindableEdge(edge),
          bindableTargets,
          emittedBindableIds,
        ),
      );
      continue;
    }

    const groupId = owner ? registerGroup(owner) : undefined;
    const element = { ...entry.element };
    if (groupId) element.groupIds = [groupId];

    if (owner && family.isBindableEntity(owner) && entry.shape) {
      const key = family.ownerKey(owner);
      const candidate = key ? bindableTargets.get(key) : undefined;
      if (
        candidate &&
        !assignedShapeIds.has(candidate.id) &&
        candidate.shape === entry.shape
      ) {
        element.id = candidate.id;
        assignedShapeIds.add(candidate.id);
      }
    }

    if (family.isContainerFrame(entry, owner)) buckets.containers.push(element);
    else if (family.isLifeline(entry)) buckets.lifelines.push(element);
    else buckets.nodes.push(element);
  }

  stripDanglingBindings(buckets.arrows, assignedShapeIds);

  for (const entry of textEntries) {
    const owner = family.classifyOwner(entry.node);
    const groupId = owner ? registerGroup(owner) : undefined;
    const element = { ...entry.element };
    if (groupId) element.groupIds = [groupId];
    const cluster = !owner ? family.findCluster(entry.node) : null;
    if (cluster && family.isTitleText(entry, cluster)) {
      const band = buildTitleBand(entry, clusterMeta.get(cluster), preset);
      if (band) buckets.titleBands.push(band);
    }
    buckets.texts.push(element);
  }

  return assembleLayers(buckets);
}
