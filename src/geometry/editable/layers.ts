import type { EditableLayer, LayerBuckets } from "./types.ts";

export const LAYER_ORDER: readonly EditableLayer[] = [
  "containers",
  "lifelines",
  "arrows",
  "titleBands",
  "nodes",
  "texts",
];

export function createLayerBuckets(): LayerBuckets {
  return {
    containers: [],
    lifelines: [],
    arrows: [],
    titleBands: [],
    nodes: [],
    texts: [],
  };
}

export function assembleLayers(
  buckets: LayerBuckets,
): Record<string, unknown>[] {
  return LAYER_ORDER.flatMap((layer) => buckets[layer]);
}
