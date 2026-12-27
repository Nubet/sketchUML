import type { ParseOptions, ParseResult } from "../api.ts";

export {
  createParser,
  type ColorSpace,
  type ElementMode,
  type ParseOptions,
  type ParserEnvironment,
  type ParseResult,
} from "../api.ts";
export type { Diagnostic } from "../diagnostics.ts";
export type {
  ArrowBinding,
  Arrowhead,
  BoundElement,
  ElementPoint,
  ExcalidrawArrowElement,
  ExcalidrawElement,
  ExcalidrawElementBase,
  ExcalidrawLineElement,
  ExcalidrawShapeElement,
  ExcalidrawTextElement,
  FillStyle,
  FixedSegment,
  FontFamilyValue,
  Roundness,
  StrokeStyle,
} from "../elements/excalidraw.ts";
export type { TextLabelMetadata } from "../elements/metadata.ts";
export type { ElementOverrides, TextOverride } from "../elements/overrides.ts";
export {
  resolveStyle,
  SketchUMLError,
  styleChoices,
  type ResolvedStyle,
  type SketchUMLErrorCode,
  type SketchUMLStyleOptions,
  type StyleConfigFile,
} from "../options.ts";
export type { Role, RolePalette } from "../semantic.ts";
export type { DiagramStyle } from "../styles.ts";
export type { Look } from "../visual.ts";

export declare function parsePlantUMLToExcalidraw(
  source: string,
  options?: ParseOptions,
): Promise<ParseResult>;
