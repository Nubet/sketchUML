import {
  existsSync,
  realpathSync,
  mkdirSync,
  writeFileSync,
  renameSync,
  unlinkSync,
} from "node:fs";
import { dirname, resolve, join, basename } from "node:path";
import { randomUUID } from "node:crypto";

function identity(path) {
  const absolute = resolve(path);
  if (existsSync(absolute)) return realpathSync(absolute);
  const parent = dirname(absolute);
  return parent === absolute
    ? absolute
    : join(identity(parent), basename(absolute));
}
function failure(code, message) {
  return Object.assign(new Error(message), { code });
}
export function planOutputs(command) {
  const paths = [command.output, command["save-config"]]
    .filter(Boolean)
    .map(identity);
  const source =
    command.source === undefined && command.input !== "-"
      ? identity(command.input)
      : undefined;
  if (new Set(paths).size !== paths.length || paths.includes(source))
    throw failure(
      "OUTPUT_CONFLICT",
      "Output paths must differ from each other and the source.",
    );
  const overwrites = paths.filter(existsSync);
  if (overwrites.length && !command.force)
    throw failure(
      "OUTPUT_EXISTS",
      `File already exists: ${overwrites[0]}. Use --force to replace it.`,
    );
  return { overwrites };
}
export function writeOutput(path, data, force) {
  mkdirSync(dirname(path), { recursive: true });
  if (!force) {
    try {
      writeFileSync(path, data, { flag: "wx" });
    } catch (error) {
      if (error.code === "EEXIST")
        throw failure(
          "OUTPUT_EXISTS",
          `File already exists: ${path}. Use --force to replace it.`,
        );
      throw error;
    }
    return;
  }
  const temporary = join(dirname(path), `.sketchuml-${randomUUID()}.tmp`);
  try {
    writeFileSync(temporary, data, { flag: "wx" });
    renameSync(temporary, path);
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
  }
}
