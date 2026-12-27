import { createReporter } from "./report.mjs";
import { planOutputs, guardOutputs, writeOutput } from "./output.mjs";
import { readFileSync } from "node:fs";
async function createNodeRenderer() {
  const runtime = await import("../src/runtime/node.mjs");
  return runtime.createNodeRenderer();
}
import { presets } from "../src/styles.ts";
import { choices } from "./options.mjs";
import { help } from "./help.mjs";
import { parseCommand } from "./arguments.mjs";
import { readSource } from "./input.mjs";
async function render(
  source,
  { style, scale, transparent, overrides, maxWidth, maxHeight },
  createRenderer,
) {
  const renderer = await createRenderer();
  const input = {
    source,
    style,
    scale: Number(scale),
    transparent,
    overrides,
    maxWidth,
    maxHeight,
  };
  const { scene } = await renderer.prepare(input);
  return { renderer, input, scene };
}

function writeStdout(data) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    process.stdout.on("error", fail);
    process.stdout.write(data, (error) => {
      if (error) {
        fail(error);
        return;
      }
      if (settled) return;
      settled = true;
      process.stdout.off("error", fail);
      resolve();
    });
  });
}

export async function execute(
  args,
  { createRenderer = createNodeRenderer } = {},
) {
  const reporter = createReporter(args);
  const { report, warn } = reporter;
  const start = performance.now();
  let code = "INVALID_ARGUMENTS";
  try {
    const command = parseCommand(args);
    if (command.version) {
      const { version } = JSON.parse(
        readFileSync(new URL("../package.json", import.meta.url), "utf8"),
      );
      return report({ version }, version);
    }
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
    let sourceIdentity;
    const source =
      command.source ??
      readSource(command.input, (identity) => (sourceIdentity = identity));
    code = "OUTPUT_ERROR";
    const toStdout = command.output === "-";
    const outputs =
      command.check || command["list-elements"]
        ? {}
        : toStdout
          ? command["save-config"]
            ? planOutputs(
                {
                  ...command,
                  output: command["save-config"],
                  "save-config": undefined,
                },
                sourceIdentity,
              )
            : {}
          : planOutputs(command, sourceIdentity);
    code = "RENDER_ERROR";
    const { renderer, input, scene } = await render(
      source,
      command,
      createRenderer,
    );
    if (!reporter.json)
      for (const warning of scene.warnings)
        warn(`[${warning.code}] ${warning.message}`);
    if (command.strict && scene.warnings.length)
      throw Object.assign(new Error("Diagram has warnings."), {
        code: "WARNINGS_AS_ERRORS",
        warnings: scene.warnings,
      });
    if (command.check)
      return report(
        {
          mode: "check",
          source: command.input,
          durationMs: Math.round(performance.now() - start),
          warnings: scene.warnings,
        },
        `Valid diagram: ${command.input}`,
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
    if (toStdout) {
      await writeStdout(data);
      if (command["save-config"]) {
        const configPlan = { output: outputs.output };
        const validate = guardOutputs(
          {
            ...command,
            output: command["save-config"],
            "save-config": undefined,
          },
          configPlan,
          sourceIdentity,
        );
        const saved = writeOutput(
          configPlan.output,
          JSON.stringify(config, null, 2) + "\n",
          command.force,
          validate,
        );
        if (saved.replaced) warn(`replacing ${saved.path}`);
        for (const warning of saved.warnings ?? []) warn(warning.message);
      }
      return;
    }
    const output = outputs.output;
    const validate = guardOutputs(command, outputs, sourceIdentity);
    const writes = [writeOutput(output, data, command.force, validate)];
    if (command["save-config"]) {
      const target = outputs.config;
      writes.push(
        writeOutput(
          target,
          JSON.stringify(config, null, 2) + "\n",
          command.force,
          validate,
        ),
      );
    }
    const overwrites = writes
      .filter((write) => write.replaced)
      .map((write) => write.path);
    const cleanupWarnings = writes.flatMap((write) => write.warnings ?? []);
    if (!reporter.json) {
      for (const path of overwrites) warn(`replacing ${path}`);
      for (const warning of cleanupWarnings) warn(warning.message);
    }
    report(
      {
        source: command.input,
        output: command.output,
        preset: command.preset.id,
        ...size,
        durationMs: Math.round(performance.now() - start),
        warnings: [
          ...scene.warnings,
          ...cleanupWarnings,
          ...overwrites.map((path) => ({
            code: "OUTPUT_OVERWRITE",
            severity: "warning",
            message: `Replacing existing file: ${path}`,
          })),
        ],
      },
      output,
    );
  } catch (error) {
    if (
      [
        "INVALID_ARGUMENTS",
        "INVALID_SOURCE",
        "PLANTUML_SYNTAX_ERROR",
        "RENDER_ERROR",
        "OUTPUT_EXISTS",
        "OUTPUT_CONFLICT",
        "WARNINGS_AS_ERRORS",
      ].includes(error.code)
    )
      code = error.code;
    reporter.failure(code, error);
    return 1;
  }
}
