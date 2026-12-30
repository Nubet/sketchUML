import type {
  Arrowhead,
  ElementPoint,
  ExcalidrawElementBase,
  FixedSegment,
  FontFamilyValue,
} from "./excalidraw.ts";

type ElementStyle = Partial<
  Pick<
    ExcalidrawElementBase,
    | "id"
    | "angle"
    | "strokeColor"
    | "backgroundColor"
    | "fillStyle"
    | "strokeWidth"
    | "strokeStyle"
    | "roughness"
    | "opacity"
    | "groupIds"
    | "roundness"
    | "locked"
    | "link"
    | "customData"
  >
>;
interface GeometryBase extends ElementStyle {
  x: number;
  y: number;
  width?: number;
  height?: number;
}
export interface GeometryShape extends GeometryBase {
  type: "rectangle" | "ellipse" | "diamond";
  width: number;
  height: number;
}
export interface GeometryLine extends GeometryBase {
  type: "line";
  points: ElementPoint[];
}
export interface GeometryArrow extends GeometryBase {
  type: "arrow";
  points: ElementPoint[];
  start?: { id: string };
  end?: { id: string };
  startArrowhead?: Arrowhead | null;
  endArrowhead?: Arrowhead | null;
  elbowed?: boolean;
  fixedSegments?: FixedSegment[];
}
export interface GeometryText extends GeometryBase {
  type: "text";
  text: string;
  fontSize?: number;
  fontFamily?: FontFamilyValue;
  lineHeight?: number;
}
export type GeometryElement =
  GeometryShape | GeometryLine | GeometryArrow | GeometryText;
