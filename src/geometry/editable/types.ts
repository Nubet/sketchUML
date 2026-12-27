import type { Shape, Stroke } from "../shapes.ts";

export interface OrderedEntry {
  node: SVGElement;
  stroke?: Stroke;
  shape?: Shape;
  element: Record<string, unknown>;
}

export interface TextEntry {
  node: SVGTextElement;
  element: Record<string, unknown>;
  width: number;
  height: number;
}

export type DiagramFamily =
  "CLASS" | "SEQUENCE" | "STATE" | "ACTIVITY" | "DESCRIPTION" | "UNKNOWN";

export type EditableLayer =
  "containers" | "lifelines" | "arrows" | "titleBands" | "nodes" | "texts";

export interface LayerBuckets {
  containers: Record<string, unknown>[];
  lifelines: Record<string, unknown>[];
  arrows: Record<string, unknown>[];
  titleBands: Record<string, unknown>[];
  nodes: Record<string, unknown>[];
  texts: Record<string, unknown>[];
}

export interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface BindableTarget {
  id: string;
  shape: Shape;
  bounds: Bounds;
}

export interface ClusterMeta {
  fill?: string;
  opacity?: number;
  bounds?: Bounds;
  strokeWidth?: number;
}

export interface EdgeGroup {
  edge: Element;
  entries: OrderedEntry[];
  shafts: Stroke[];
  markers: Stroke[];
}

export interface FamilyRule {
  readonly id: DiagramFamily;
  classifyOwner(node: SVGElement): Element | null;
  ownerKey(owner: Element): string | undefined;
  isBindableEntity(owner: Element): boolean;
  findCluster(node: SVGElement): Element | null;
  isContainerFrame(entry: OrderedEntry, owner: Element | null): boolean;
  isLifeline(entry: OrderedEntry): boolean;
  findEdge(node: SVGElement): Element | null;
  isBindableEdge(edge: Element): boolean;
  isTitleText(entry: TextEntry, cluster: Element): boolean;
}
