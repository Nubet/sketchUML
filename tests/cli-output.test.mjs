import test from "node:test";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  rmSync,
  mkdirSync,
  symlinkSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { planOutputs, guardOutputs, writeOutput } from "../cli/output.mjs";

// Match the CLI's canonical paths when the OS temp directory uses an alias.
const temporaryDirectory = fs.realpathSync.native(tmpdir());

test("missing destination aliases respect filesystem case sensitivity", (t) => {
  const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-case-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const input = join(directory, "source.puml");
  writeFileSync(input, "source");
  const probe = join(directory, "CaseProbe");
  writeFileSync(probe, "probe");
  const insensitive = fs.existsSync(join(directory, "caseprobe"));
  for (const suffix of ["diagram.svg", "missing/nested/diagram.svg"]) {
    const command = {
      input,
      output: join(directory, suffix),
      "save-config": join(directory, suffix.toUpperCase()),
      force: true,
    };
    if (insensitive)
      assert.throws(() => planOutputs(command), { code: "OUTPUT_CONFLICT" });
    else assert.ok(planOutputs(command).config);
  }
});

test("write guards reject destinations redirected to the source", (t) => {
  const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-guard-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const original = join(directory, "original");
  const redirected = join(directory, "redirected");
  mkdirSync(original);
  mkdirSync(redirected);
  const link = join(directory, "link");
  try {
    symlinkSync(
      original,
      link,
      process.platform === "win32" ? "junction" : "dir",
    );
  } catch (error) {
    if (error.code === "EPERM") return t.skip("Symlinks unavailable");
    throw error;
  }
  const input = join(redirected, "diagram.svg");
  writeFileSync(input, "source");
  for (const option of ["output", "save-config"]) {
    const command = {
      input,
      output: join(directory, "out.svg"),
      force: true,
      [option]: join(link, "diagram.svg"),
    };
    const plan = planOutputs(command);
    const validate = guardOutputs(command, plan);
    rmSync(link);
    symlinkSync(
      redirected,
      link,
      process.platform === "win32" ? "junction" : "dir",
    );
    assert.throws(() => writeOutput(plan.output, "new", true, validate), {
      code: "OUTPUT_CONFLICT",
    });
    assert.equal(readFileSync(input, "utf8"), "source");
    rmSync(link);
    symlinkSync(
      original,
      link,
      process.platform === "win32" ? "junction" : "dir",
    );
  }
});

test("failed exclusive writes remove partial files and close their descriptor", (t) => {
  const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-partial-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const output = join(directory, "diagram.svg");
  const originalWrite = fs.writeFileSync;
  const failure = Object.assign(new Error("Disk full"), { code: "ENOSPC" });
  let descriptor;
  const mock = t.mock.method(fs, "writeFileSync", (fd) => {
    descriptor = fd;
    originalWrite(fd, "partial");
    throw failure;
  });
  syncBuiltinESMExports();
  try {
    assert.throws(() => writeOutput(output, "complete", false), failure);
    assert.equal(fs.existsSync(output), false);
    assert.deepEqual(fs.readdirSync(directory), []);
    assert.throws(() => fs.fstatSync(descriptor), { code: "EBADF" });
  } finally {
    mock.mock.restore();
    syncBuiltinESMExports();
  }
  writeFileSync(output, "existing");
  assert.throws(() => writeOutput(output, "new", false), {
    code: "OUTPUT_EXISTS",
  });
  assert.equal(readFileSync(output, "utf8"), "existing");
});

test("exclusive publication preserves a concurrently created destination", (t) => {
  const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-publish-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const output = join(directory, "diagram.svg");
  const originalLink = fs.linkSync;
  const mock = t.mock.method(fs, "linkSync", (temporary, target) => {
    assert.equal(readFileSync(temporary, "utf8"), "complete");
    writeFileSync(target, "concurrent");
    originalLink(temporary, target);
  });
  syncBuiltinESMExports();
  try {
    assert.throws(() => writeOutput(output, "complete", false), {
      code: "OUTPUT_EXISTS",
    });
    assert.equal(readFileSync(output, "utf8"), "concurrent");
    assert.deepEqual(fs.readdirSync(directory), ["diagram.svg"]);
  } finally {
    mock.mock.restore();
    syncBuiltinESMExports();
  }
});

test("temporary cleanup failures preserve publication and the original write error", (t) => {
  const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-cleanup-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const output = join(directory, "diagram.svg");
  const cleanup = t.mock.method(fs, "unlinkSync", () => {
    throw Object.assign(new Error("Cleanup denied"), { code: "EACCES" });
  });
  syncBuiltinESMExports();
  try {
    const result = writeOutput(output, "complete", false);
    assert.equal(result.replaced, false);
    assert.equal(readFileSync(output, "utf8"), "complete");
    assert.equal(result.warnings[0].code, "OUTPUT_CLEANUP_FAILED");
    assert.match(result.warnings[0].message, /Cleanup denied/);
    assert.match(result.warnings[0].message, /\.sketchuml-.*\.tmp/);
    const failure = Object.assign(new Error("Disk full"), { code: "ENOSPC" });
    const write = t.mock.method(fs, "writeFileSync", () => {
      throw failure;
    });
    syncBuiltinESMExports();
    try {
      assert.throws(() => writeOutput(output, "new", false), failure);
      assert.equal(readFileSync(output, "utf8"), "complete");
    } finally {
      write.mock.restore();
    }
  } finally {
    cleanup.mock.restore();
    syncBuiltinESMExports();
  }
});

test("unsupported hard links use exclusive copying without overwriting", (t) => {
  const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-copy-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const output = join(directory, "diagram.svg");
  let linkError = "ENOTSUP";
  let concurrent = false;
  const mock = t.mock.method(fs, "linkSync", () => {
    if (concurrent) writeFileSync(output, "concurrent");
    throw Object.assign(new Error(linkError), { code: linkError });
  });
  syncBuiltinESMExports();
  try {
    for (const code of ["ENOTSUP", "EOPNOTSUPP", "ENOSYS", "EXDEV", "EPERM"]) {
      linkError = code;
      assert.equal(writeOutput(output, "complete", false).replaced, false);
      assert.equal(readFileSync(output, "utf8"), "complete");
      assert.deepEqual(fs.readdirSync(directory), ["diagram.svg"]);
      rmSync(output);
    }
    concurrent = true;
    assert.throws(() => writeOutput(output, "new", false), {
      code: "OUTPUT_EXISTS",
    });
    assert.equal(readFileSync(output, "utf8"), "concurrent");
    assert.deepEqual(fs.readdirSync(directory), ["diagram.svg"]);
    concurrent = false;
    rmSync(output);
    linkError = "EIO";
    assert.throws(() => writeOutput(output, "new", false), { code: "EIO" });
    assert.deepEqual(fs.readdirSync(directory), []);
  } finally {
    mock.mock.restore();
    syncBuiltinESMExports();
  }
});

test("output policy protects source, config and concurrent writes", (t) => {
  const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-output-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const input = join(directory, "source.puml");
  const output = join(directory, "diagram.svg");
  writeFileSync(input, "source");
  assert.throws(() => planOutputs({ input, output: input, force: true }), {
    code: "OUTPUT_CONFLICT",
  });
  assert.throws(() => planOutputs({ input, output, "save-config": output }), {
    code: "OUTPUT_CONFLICT",
  });
  assert.throws(() => planOutputs({ input, output, "save-config": input }), {
    code: "OUTPUT_CONFLICT",
  });
  planOutputs({ input, output });
  writeFileSync(output, "concurrent");
  assert.throws(() => writeOutput(output, "new", false), {
    code: "OUTPUT_EXISTS",
  });
  assert.equal(readFileSync(output, "utf8"), "concurrent");
  writeOutput(output, "replacement", true);
  assert.equal(readFileSync(output, "utf8"), "replacement");
});

test("forced replacement reports write-time state and preserves private modes", (t) => {
  const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-mode-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const input = join(directory, "source.puml");
  const output = join(directory, "result.svg");
  writeFileSync(input, "source");
  const plan = planOutputs({ input, output, force: true });
  writeFileSync(output, "concurrent", { mode: 0o600 });
  assert.equal(writeOutput(plan.output, "replacement", true).replaced, true);
  if (process.platform !== "win32")
    assert.equal(statSync(output).mode & 0o777, 0o600);
  rmSync(output);
  assert.equal(writeOutput(plan.output, "created", true).replaced, false);
  if (process.platform !== "win32") {
    const regular = join(directory, "regular.svg");
    writeOutput(regular, "created", false);
    assert.equal(statSync(output).mode & 0o777, statSync(regular).mode & 0o777);
    assert.equal(statSync(output).mode & 0o777, 0o666 & ~process.umask());
  }
});

test(
  "source and output planning agree on symlink targets",
  {
    skip:
      process.platform === "win32"
        ? "POSIX symlink-relative parent traversal"
        : false,
  },
  (t) => {
    const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-link-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const actual = join(directory, "actual");
    mkdirSync(join(actual, "sub"), { recursive: true });
    const link = join(directory, "link");
    try {
      symlinkSync(
        join(actual, "sub"),
        link,
        process.platform === "win32" ? "junction" : "dir",
      );
    } catch (error) {
      if (error.code === "EPERM") {
        t.skip("Symlink creation unavailable");
        return;
      }
      throw error;
    }
    const source = join(actual, "source.puml");
    writeFileSync(source, "original");
    const input = link + "/../source.puml";
    assert.equal(readFileSync(input, "utf8"), "original");
    assert.throws(
      () =>
        planOutputs({
          input,
          output: join(directory, "out.svg"),
          "save-config": source,
          force: true,
        }),
      { code: "OUTPUT_CONFLICT" },
    );
    assert.equal(readFileSync(source, "utf8"), "original");
  },
);

test("linked destination parents produce the path used by the writer", (t) => {
  const directory = mkdtempSync(join(temporaryDirectory, "sketchuml-parent-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const actual = join(directory, "actual");
  mkdirSync(actual);
  const link = join(directory, "link");
  try {
    symlinkSync(
      actual,
      link,
      process.platform === "win32" ? "junction" : "dir",
    );
  } catch (error) {
    if (error.code === "EPERM") {
      t.skip("Symlink creation unavailable");
      return;
    }
    throw error;
  }
  const input = join(directory, "source.puml");
  writeFileSync(input, "source");
  const output = join(link, "diagram.svg");
  const plan = planOutputs({ input, output, force: true });
  assert.equal(plan.output, join(actual, "diagram.svg"));
  writeOutput(plan.output, "diagram", true);
  assert.equal(readFileSync(output, "utf8"), "diagram");
});

test(
  "destinations preserve symlink traversal for existing and missing files",
  {
    skip: process.platform === "win32" ? "POSIX symlink traversal" : false,
  },
  (t) => {
    const directory = mkdtempSync(
      join(temporaryDirectory, "sketchuml-traversal-"),
    );
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const actual = join(directory, "actual");
    mkdirSync(join(actual, "sub"), { recursive: true });
    const link = join(directory, "link");
    try {
      symlinkSync(join(actual, "sub"), link, "dir");
    } catch (error) {
      if (error.code === "EPERM") {
        t.skip("Symlink creation unavailable");
        return;
      }
      throw error;
    }
    const input = join(actual, "source.puml");
    writeFileSync(input, "source");
    const traversal = link + "/../";
    assert.throws(
      () =>
        planOutputs({ input, output: traversal + "source.puml", force: true }),
      { code: "OUTPUT_CONFLICT" },
    );
    for (const suffix of ["existing.svg", "new.svg", "missing/nested.svg"]) {
      const expected = join(actual, suffix);
      if (suffix === "existing.svg") writeFileSync(expected, "previous");
      const output = traversal + suffix;
      const config = traversal + "config/" + suffix + ".json";
      const plan = planOutputs({
        input,
        output,
        "save-config": config,
        force: true,
      });
      assert.equal(plan.output, expected);
      assert.equal(plan.config, join(actual, "config", suffix + ".json"));
      assert.throws(
        () =>
          planOutputs({ input, output, "save-config": expected, force: true }),
        { code: "OUTPUT_CONFLICT" },
      );
      writeOutput(plan.output, "diagram", true);
      writeOutput(plan.config, "{}", false);
      assert.equal(readFileSync(output, "utf8"), "diagram");
      assert.equal(readFileSync(config, "utf8"), "{}");
    }
  },
);
