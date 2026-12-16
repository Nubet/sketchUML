import { preparePlantUml, plantUml } from "./jvm.mjs";
import { sourceError } from "../../src/plantuml/source.ts";
import { renderConfig } from "../../src/styles.ts";

export async function layoutDiagram(source, options) {
  const issue = sourceError(source);
  if (issue)
    throw Object.assign(Error(issue.message), { code: "INVALID_SOURCE" });
  await preparePlantUml();
  let svg;
  try {
    svg = plantUml(source, "svg", options).toString("utf8");
  } catch (error) {
    const line = Number(
      /Error line (\d+)/i.exec(error.stderr?.toString())?.[1],
    );
    if (!line) throw error;
    throw Object.assign(Error(`PlantUML syntax error. Check line ${line}.`), {
      code: "PLANTUML_SYNTAX_ERROR",
      line,
    });
  }
  if (
    svg.length > 1000000 ||
    (svg.match(/<(?:text|rect|path|polygon|line|ellipse)\b/g) ?? []).length >
      1500
  )
    throw Error("Layout exceeds limits. Split the diagram.");
  return svg;
}

export async function exportDiagram(
  renderer,
  svg,
  { style, scale, transparent, source },
) {
  const preset = renderConfig(style, scale, transparent);
  if (style.semantic) preset.sourceLines = source?.split(/\r?\n/);
  const result = await renderer.render({ svg, preset, maxPixels: 16000000 });
  if (Buffer.byteLength(result.svg) + result.png.length > 12000000)
    throw Error(
      "Export exceeds limits. Reduce the scale or split the diagram.",
    );
  return result;
}
