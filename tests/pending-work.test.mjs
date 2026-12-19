import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";

test("pending operations await unreferenced timers and release the process", () => {
  const module = new URL("../src/runtime/pending-work.mjs", import.meta.url)
    .href;
  const result = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import { withPendingWork } from ${JSON.stringify(module)};
    const later = (callback) => setTimeout(callback, 20).unref();
    const value = await withPendingWork(() => new Promise(resolve => later(() => resolve('exported'))));
    console.log(value);
    try {
      await withPendingWork(() => new Promise((resolve, reject) => later(() => reject(Error('failure')))));
    } catch (error) { console.log(error.message); }
    setTimeout(() => console.log('background'), 60000).unref();
  `,
    ],
    { encoding: "utf8", timeout: 5000 },
  );
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "exported\nfailure");
});
