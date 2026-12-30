export const seedSequence = { start: 12345, step: 7919 } as const;

export interface RenderConfig {
  mode?: "editable" | "primitives";
  elbow?: boolean;
  elementOverrides?: import("./elements/overrides.ts").ElementOverrides;
  sourceLines?: string[];
  style?: import("./styles.ts").DiagramStyle;
  layout: { scale: number; curveTolerance: number; clearance: number };
  appearance: {
    surfaceInk?: string;
    ink: string;
    paper: string;
    activation: string;
    stroke: number;
    detail: number;
    roughness: number;
    markerRoughness: number;
    fontSize: number;
    captionSize: number;
    markers: Record<
      "triangle" | "diamond" | "open" | "message",
      { length: number; width: number }
    >;
  };
  export: { padding: number; background: string | false; pngScale: number };
}

export const excalidrawPreset = {
  layout: { scale: 1.75, curveTolerance: 0.65, clearance: 3 },
  appearance: {
    ink: "#1e1e1e",
    paper: "#ffffff",
    activation: "#e9ecef",
    stroke: 2,
    detail: 1,
    roughness: 1,
    markerRoughness: 0.25,
    fontSize: 20,
    captionSize: 16,
    markers: {
      triangle: { length: 19, width: 16 },
      diamond: { length: 22, width: 13 },
      open: { length: 16, width: 13 },
      message: { length: 15, width: 12 },
    },
  },
  export: { padding: 18, background: "#ffffff", pngScale: 2 },
} satisfies RenderConfig;
