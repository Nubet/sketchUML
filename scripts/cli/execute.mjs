import { resolve } from "node:path";
import { planOutputs, writeOutput } from "./output.mjs";
import { createNodeRenderer } from "../../src/runtime/node.mjs";
import { presets } from "../../src/styles.ts";
import { choices } from "../diagram-options.mjs";
import { help } from "./help.mjs";
import { parseCommand } from "./arguments.mjs";
import { readSource } from "./input.mjs";
async function render(
  source,
  { style, scale, transparent, overrides },
  createRenderer,
) {
  const renderer = await createRenderer();
  const input = { source, style, scale: Number(scale), transparent, overrides };
  const { scene } = await renderer.prepare(input);
  return { renderer, input, scene };
}

export async function execute(
  args,
  { createRenderer = createNodeRenderer } = {},
) {
  // Select the error format even when argument parsing fails.

  const end = args.indexOf("--");
  const json = (end < 0 ? args : args.slice(0, end)).includes("--json");

  function report(result, text) {
    console.log(json ? JSON.stringify({ success: true, ...result }) : text);
  }

  const start = performance.now();
  let code = "INVALID_ARGUMENTS";
  try {
    const command = parseCommand(args);
    if (command.help) return report({ help }, help);
    if (command["list-presets"]) {
      const ids = presets.map(({ id }) => id);
      return report({ presets: ids }, ids.join("\n"));
    }

    if (command["list-options"])
      return report({ options: choices }, JSON.stringify(choices, null, 2));
    const config = {
      preset: command.preset.id,
      style: command.style,
      scale: command.scale,
      transparent: command.transparent,
    };
    if (command["print-config"])
      return report({ config }, JSON.stringify(config, null, 2));

    code = "INPUT_ERROR";
    const source = command.source ?? readSource(command.input);
    code = "OUTPUT_ERROR";
    const outputs = planOutputs(command);
    code = "RENDER_ERROR";
    const { renderer, input, scene } = await render(
      source,
      command,
      createRenderer,
    );
    if (command["list-elements"])
      return report(
        { elements: scene.labels, warnings: scene.warnings },
        JSON.stringify(scene.labels, null, 2),
      );
    const png = command.format === ".png";
    const result = await renderer.export(scene, input, command.format.slice(1));
    const data = png ? Buffer.from(await result.arrayBuffer()) : result;
    const size =
      command.format === ".excalidraw"
        ? {}
        : png
          ? { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
          : {
              width: Number(/\bwidth="([\d.]+)"/.exec(result)?.[1]),
              height: Number(/\bheight="([\d.]+)"/.exec(result)?.[1]),
            };

    code = "OUTPUT_ERROR";
    const output = resolve(command.output);
    writeOutput(output, data, command.force);
    if (command["save-config"]) {
      const target = resolve(command["save-config"]);
      writeOutput(
        target,
        JSON.stringify(config, null, 2) + "\n",
        command.force,
      );
    }
    if (!json)
      for (const path of outputs.overwrites)
        console.error(`SketchUML: replacing ${path}`);
    report(
      {
        source: command.input,
        output: command.output,
        preset: command.preset.id,
        ...size,
        durationMs: Math.round(performance.now() - start),
        warnings: scene.warnings,
      },
      output,
    );
  } catch (error) {
    process.exitCode = 1;
    if (!json) return console.error(`SketchUML: ${error.message}`);
    if (error.code && !/^E[A-Z]+$/.test(error.code)) code = error.code;
    console.log(
      JSON.stringify({
        success: false,
        error: { code, line: error.line, message: error.message },
      }),
    );
  }
}
