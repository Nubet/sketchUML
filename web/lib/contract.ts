import type { DiagramStyle } from "../../src/styles";
export type TextLabel = {
  id: string;
  text: string;
  color: string;
  fontSize: number;
  baseFontSize: number;
  baseColor: string;
};
export type Settings = {
  overrides?: import("../../src/elements/overrides").ElementOverrides;
  transparent: boolean;
  scale: 1 | 2 | 3;
  presetId: string;
  style: DiagramStyle;
};
export type RenderInput = Settings & { source: string };
export type Result = {
  labels: TextLabel[];
  warnings: import("../../src/diagnostics.ts").Diagnostic[];
  reused: boolean;
  svg: string;
  ms: number;
  export: (format: "svg" | "png" | "excalidraw") => Promise<Blob>;
};
export type Failure = { error: string; line?: number };
export type Example = { name: string; source: string };
export { maxBytes } from "../../src/plantuml/source";
