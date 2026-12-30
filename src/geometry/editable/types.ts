import type { GeometryElement, GeometryText } from "../../elements/geometry.ts";
import type { Shape, Stroke } from "../shapes.ts";

export interface OrderedEntry {
  node: SVGElement;
  stroke?: Stroke;
  shape?: Shape;
  element: GeometryElement;
}

export interface TextEntry {
  node: SVGTextElement;
  element: GeometryText;
  width: number;
  height: number;
}

export type DiagramFamily =
  "CLASS" | "SEQUENCE" | "STATE" | "ACTIVITY" | "DESCRIPTION" | "UNKNOWN";

export type EditableLayer =
  "containers" | "lifelines" | "arrows" | "titleBands" | "nodes" | "texts";

export interface LayerBuckets {
  containers: GeometryElement[];
  lifelines: GeometryElement[];
  arrows: GeometryElement[];
  titleBands: GeometryElement[];
  nodes: GeometryElement[];
  texts: GeometryElement[];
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
