import type { GeometryElement } from "../../elements/geometry.ts";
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

export function assembleLayers(buckets: LayerBuckets): GeometryElement[] {
  return LAYER_ORDER.flatMap((layer) => buckets[layer]);
}
