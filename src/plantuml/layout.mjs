import { sourceError } from "./source.ts";

export function layoutOptions(style = {}) {
  const options = {};
  if (style.hierarchy)
    Object.assign(options, {
      packageFontSize: 17,
      rectangleFontSize: 17,
      nodeFontSize: 17,
    });
  const spacing = {
    wide: [60, 85, 12],
    compact: [25, 40, 4],
    normal: [38, 65, 7],
  }[style.spacing];
  if (spacing) {
    const [nodesep, ranksep, padding] = spacing;
    Object.assign(options, {
      nodesep,
      ranksep,
      padding,
      sequenceMessageSpacing: padding,
    });
  }
  if (style.routing === "polyline") options.linetype = "polyline";
  return options;
}

const types = {
  ActivityDiagram3: "ACTIVITY",
  ActivityDiagram: "ACTIVITY",
  ClassDiagram: "CLASS",
  ObjectDiagram: "CLASS",
  SequenceDiagram: "SEQUENCE",
  StateDiagram: "STATE",
  DescriptionDiagram: "DESCRIPTION",
};

export function createLayoutEngine(engine) {
  let tail = Promise.resolve();
  return function layout(source, style = {}) {
    const issue = sourceError(source);
    if (issue)
      return Promise.reject(
        Object.assign(Error(issue.message), { code: "INVALID_SOURCE" }),
      );
    const options = layoutOptions(style);
    const settings = Object.entries(options)
      .map(([name, value]) => `skinparam ${name} ${value}`)
      .join("\n");
    const input = source.replace(
      /(@startuml[^\r\n]*)(\r?\n)/i,
      `$1$2${settings}\n`,
    );
    const task = tail.then(
      () =>
        new Promise((resolve, reject) => {
          engine.renderSvg(input, (json) => {
            try {
              const result = JSON.parse(json);
              if (!result.valid)
                throw Object.assign(
                  Error(
                    `PlantUML syntax error. Check line ${Math.max(1, (result.errorLineNumber ?? 1) - (settings ? settings.split("\n").length : 1))}. ${result.errorMessage ?? "Invalid PlantUML source"}`,
                  ),
                  {
                    code: "PLANTUML_SYNTAX_ERROR",
                    line: result.errorLineNumber
                      ? Math.max(
                          1,
                          result.errorLineNumber -
                            (settings ? settings.split("\n").length : 1),
                        )
                      : undefined,
                  },
                );
              const svg = result.svg
                .replace(
                  /data-source-line="(\d+)"/g,
                  (_, line) =>
                    `data-source-line="${Math.max(0, Number(line) - (settings ? settings.split("\n").length : 1))}"`,
                )
                .replace(
                  "<svg ",
                  `<svg data-diagram-type="${types[result.diagramType] ?? "UNKNOWN"}" `,
                );
              if (
                svg.length > 1000000 ||
                (svg.match(/<(?:text|rect|path|polygon|line|ellipse)\b/g) ?? [])
                  .length > 1500
              )
                throw Error("Layout exceeds limits. Split the diagram.");
              resolve(svg);
            } catch (error) {
              reject(error);
            }
          });
        }),
    );
    tail = task.catch(() => {});
    return task;
  };
}
