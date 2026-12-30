import type { GeometryElement } from "./elements/geometry.ts";
import type { Diagnostic } from "./diagnostics.ts";
import {
  materializeElements,
  type ExcalidrawElement,
} from "./elements/excalidraw.ts";
import {
  collectMetadata,
  type TextLabelMetadata,
} from "./elements/metadata.ts";
import {
  validateOverrides,
  type ElementOverrides,
} from "./elements/overrides.ts";
import { adapt, type GeometryEnvironment } from "./geometry/svg.ts";
import {
  resolveStyle,
  SketchUMLError,
  type SketchUMLErrorCode,
  type SketchUMLStyleOptions,
} from "./options.ts";
import { renderConfig, type DiagramStyle } from "./styles.ts";
import { sourceError } from "./plantuml/source.ts";
import { withAbort } from "./runtime/abort.ts";

export type ColorSpace = "resolved" | "light";
export type ElementMode = "editable" | "primitives";

export interface ParseOptions extends Omit<SketchUMLStyleOptions, "scale"> {
  overrides?: ElementOverrides;
  signal?: AbortSignal;
  colorSpace?: ColorSpace;
  mode?: ElementMode;
  elbow?: boolean;
}

export interface ParseResult {
  elements: ExcalidrawElement[];
  files: Record<string, never>;
  warnings: Diagnostic[];
  labels: TextLabelMetadata[];
  appState: {
    theme: DiagramStyle["theme"];
    viewBackgroundColor: string;
  };
}

export interface ParserEnvironment extends GeometryEnvironment {
  layout: (
    source: string,
    style?: DiagramStyle,
    signal?: AbortSignal,
  ) => Promise<string>;
}

const passthroughCodes = new Set<SketchUMLErrorCode>([
  "INVALID_SOURCE",
  "PLANTUML_SYNTAX_ERROR",
  "INVALID_ARGUMENTS",
]);

function normalizeError(error: unknown, signal?: AbortSignal): unknown {
  if (signal?.aborted) return signal.reason ?? error;
  if (error instanceof SketchUMLError) return error;
  if ((error as { name?: unknown })?.name === "AbortError") return error;
  const candidate = error as {
    code?: unknown;
    line?: unknown;
    message?: unknown;
  };
  const code =
    typeof candidate?.code === "string" &&
    passthroughCodes.has(candidate.code as SketchUMLErrorCode)
      ? (candidate.code as SketchUMLErrorCode)
      : "RENDER_ERROR";
  const message =
    error instanceof Error ? error.message : String(error ?? "Render failed");
  const line = typeof candidate?.line === "number" ? candidate.line : undefined;
  return new SketchUMLError(code, message, { line, cause: error });
}

function resolveRenderStyle(options: ParseOptions) {
  const {
    overrides: _overrides,
    signal: _signal,
    colorSpace = "resolved",
    mode = "editable",
    elbow = false,
    ...styleOptions
  } = options;

  if (colorSpace !== "resolved" && colorSpace !== "light")
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      'Expected colorSpace "resolved" or "light".',
    );
  if (mode !== "editable" && mode !== "primitives")
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      'Expected mode "editable" or "primitives".',
    );

  const resolved = resolveStyle({ ...styleOptions, scale: 1 });
  if (colorSpace === "light" && resolved.style.paperInk)
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      'colorSpace "light" cannot be combined with paperInk.',
    );
  if (
    colorSpace === "light" &&
    resolved.style.theme === "dark" &&
    resolved.style.semantic &&
    styleOptions.config?.style?.darkRolePalette !== undefined
  )
    throw new SketchUMLError(
      "INVALID_ARGUMENTS",
      'colorSpace "light" cannot be combined with config.style.darkRolePalette.',
    );

  const appTheme = resolved.style.theme;
  const renderResolved =
    colorSpace === "light" && appTheme === "dark" && resolved.style.semantic
      ? resolveStyle({ ...styleOptions, theme: "light", scale: 1 })
      : resolved;

  const preset = renderConfig(
    renderResolved.style,
    1,
    renderResolved.transparent,
  );
  preset.mode = mode;
  preset.elbow = elbow;
  const appStateTheme: DiagramStyle["theme"] =
    colorSpace === "light"
      ? appTheme
      : resolved.style.semantic
        ? "light"
        : appTheme;

  return { preset, appStateTheme };
}

export function createParser(environment: ParserEnvironment) {
  return async function parsePlantUMLToExcalidraw(
    source: string,
    options: ParseOptions = {},
  ): Promise<ParseResult> {
    options.signal?.throwIfAborted();
    const issue = sourceError(source);
    if (issue) throw new SketchUMLError("INVALID_SOURCE", issue.message);

    const { preset, appStateTheme } = resolveRenderStyle(options);
    if (options.overrides !== undefined) {
      try {
        validateOverrides(options.overrides);
      } catch (error) {
        throw new SketchUMLError(
          "INVALID_ARGUMENTS",
          error instanceof Error ? error.message : "Invalid element overrides",
          { cause: error },
        );
      }
      preset.elementOverrides = options.overrides;
    }

    if (preset.style?.semantic) preset.sourceLines = source.split(/\r?\n/);

    let svg: string;
    try {
      svg = await withAbort(
        environment.layout(source, preset.style, options.signal),
        options.signal,
      );
    } catch (error) {
      throw normalizeError(error, options.signal);
    }

    options.signal?.throwIfAborted();

    let rawElements: GeometryElement[];
    try {
      rawElements = adapt(svg, preset, {
        parseSvg: environment.parseSvg,
        measure: environment.measure,
      });
    } catch (error) {
      throw normalizeError(error, options.signal);
    }

    const elements = materializeElements(rawElements);

    const { labels, warnings } = collectMetadata(elements, options.overrides);

    return {
      elements,
      files: {},
      warnings,
      labels,
      appState: {
        theme: appStateTheme,
        viewBackgroundColor: preset.export.background || "#ffffff",
      },
    };
  };
}
