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
  linkSync,
  copyFileSync,
  constants,
  mkdtempSync,
  rmdirSync,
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
export function planOutputs(command, sourceIdentity) {
  const paths = [command.output, command["save-config"]]
    .filter(Boolean)
    .map(identity);
  const source =
    command.source === undefined && command.input !== "-"
      ? realpathSync.native(command.input)
      : undefined;
  const caseModes = new Map();
  const key = (path) => {
    if (existsSync(path)) {
      const stat = statSync(path);
      return `${stat.dev}:${stat.ino}`;
    }
    const parent = dirname(path);
    let insensitive = caseModes.get(parent);
    if (insensitive === undefined) {
      let ancestor = parent;
      while (!existsSync(ancestor)) ancestor = dirname(ancestor);
      const probe = mkdtempSync(join(ancestor, ".sketchuml-Case-"));
      try {
        insensitive = existsSync(join(ancestor, basename(probe).toLowerCase()));
      } finally {
        rmdirSync(probe);
      }
      caseModes.set(parent, insensitive);
    }
    const name = basename(path);
    return `${key(parent)}/${insensitive ? name.toLowerCase() : name}`;
  };
  const keys = paths.map(key);
  const sourceKey = source && key(source);
  const readKey =
    sourceIdentity && `${sourceIdentity.dev}:${sourceIdentity.ino}`;
  if (
    new Set(keys).size !== keys.length ||
    (source && keys.includes(sourceKey)) ||
    (readKey && (sourceKey !== readKey || keys.includes(readKey)))
  )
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
export function guardOutputs(command, original, sourceIdentity) {
  const targets = [original.output, original.config].filter(Boolean);
  const changed = () => {
    throw failure(
      "OUTPUT_CONFLICT",
      "Output destination changed during rendering.",
    );
  };
  const validate = () => {
    const current = planOutputs({ ...command, force: true }, sourceIdentity);
    if (
      current.output !== original.output ||
      current.config !== original.config
    )
      changed();
    for (const target of targets) if (identity(target) !== target) changed();
  };
  validate();
  const parents = targets.map((target) => {
    const path = dirname(target);
    mkdirSync(path, { recursive: true });
    return { path, canonical: identity(path), stat: statSync(path) };
  });
  return () => {
    validate();
    for (const parent of parents) {
      const current = statSync(parent.path);
      if (
        identity(parent.path) !== parent.canonical ||
        current.dev !== parent.stat.dev ||
        current.ino !== parent.stat.ino
      )
        changed();
    }
  };
}
export function writeOutput(path, data, force, validate = () => {}) {
  mkdirSync(dirname(path), { recursive: true });
  validate();
  if (!force) {
    const temporary = join(dirname(path), `.sketchuml-${randomUUID()}.tmp`);
    const fd = openSync(temporary, "wx");
    const result = { replaced: false, path, warnings: [] };
    try {
      try {
        writeFileSync(fd, data);
      } finally {
        closeSync(fd);
      }
      validate();
      // Creating a hard link publishes the complete file without replacing a
      // destination created by another process. Both names share a directory.
      try {
        linkSync(temporary, path);
      } catch (error) {
        if (
          !["ENOTSUP", "EOPNOTSUPP", "ENOSYS", "EXDEV", "EPERM"].includes(
            error.code,
          )
        )
          throw error;
        validate();
        // Node's exclusive copy refuses existing targets and attempts to remove
        // a newly created destination if the copy fails. It is not atomic.
        copyFileSync(temporary, path, constants.COPYFILE_EXCL);
      }
      return result;
    } catch (error) {
      if (error.code === "EEXIST")
        throw failure(
          "OUTPUT_EXISTS",
          `File already exists: ${path}. Use --force to replace it.`,
        );
      throw error;
    } finally {
      try {
        unlinkSync(temporary);
      } catch (error) {
        result.warnings.push({
          code: "OUTPUT_CLEANUP_FAILED",
          severity: "warning",
          message: `Could not remove temporary file ${temporary}: ${error.message}`,
        });
      }
    }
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
    chmodSync(
      temporary,
      previous ? previous.mode & 0o777 : 0o666 & ~process.umask(),
    );
    validate();
    renameSync(temporary, path);
    return { replaced: previous !== undefined, path };
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
  }
}
