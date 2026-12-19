import {
  existsSync,
  realpathSync,
  mkdirSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  statSync,
  chmodSync,
  openSync,
  closeSync,
} from "node:fs";
import { dirname, resolve, join, basename } from "node:path";
import { randomUUID } from "node:crypto";

function identity(path) {
  try {
    return realpathSync.native(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    const parent = dirname(path);
    if (parent === path) throw error;
    // Resolve links in the existing ancestor before normalizing the suffix.
    return resolve(identity(parent), basename(path));
  }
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
      ? realpathSync.native(command.input)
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
  return {
    output: paths[0],
    config: command["save-config"] ? paths[1] : undefined,
  };
}
export function writeOutput(path, data, force) {
  mkdirSync(dirname(path), { recursive: true });
  if (!force) {
    let fd;
    try {
      fd = openSync(path, "wx");
    } catch (error) {
      if (error.code === "EEXIST")
        throw failure(
          "OUTPUT_EXISTS",
          `File already exists: ${path}. Use --force to replace it.`,
        );
      throw error;
    }
    try {
      try {
        writeFileSync(fd, data);
      } finally {
        closeSync(fd);
      }
    } catch (error) {
      unlinkSync(path);
      throw error;
    }
    return { replaced: false, path };
  }
  const temporary = join(dirname(path), `.sketchuml-${randomUUID()}.tmp`);
  try {
    writeFileSync(temporary, data, { flag: "wx", mode: 0o600 });
    let previous;
    try {
      previous = statSync(path);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    if (previous) chmodSync(temporary, previous.mode & 0o777);
    renameSync(temporary, path);
    return { replaced: previous !== undefined, path };
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
  }
}
