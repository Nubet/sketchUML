import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  mkdirSync,
  existsSync,
  statSync,
  globSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, delimiter } from "node:path";
import manifest from "../package.json" with { type: "json" };
const root = mkdtempSync(join(tmpdir(), "sketchuml- "));
const cwd = join(root, "projekt \u0141\u00f3d\u017a");
const prefix = join(root, "global");
const win = process.platform === "win32";
function npm(dir, ...args) {
  return execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd: dir,
    encoding: "utf8",
    timeout: 180000,
  });
}
const source = "@startuml\nAlice -> Bob: Hello\n@enduml";
async function run(args, input = source, status = 0) {
  const bin = win ? prefix : join(prefix, "bin");
  const executable = join(bin, win ? "sketchuml.cmd" : "sketchuml");
  assert.ok(existsSync(executable), `Missing global CLI shim: ${executable}`);
  const env = {
    ...process.env,
    PATH: bin + delimiter + process.env.PATH,
    NODE_OPTIONS: "--require=./offline.cjs",
  };
  const child = spawn(
    win ? "cmd.exe" : executable,
    win
      ? ["/d", "/c", "sketchuml.cmd", ...args, "--json"]
      : [...args, "--json"],
    { cwd, env, timeout: 30000 },
  );
  let out = "",
    error = "";
  child.stdout.on("data", (b) => (out += b));
  child.stderr.on("data", (b) => (error += b));
  child.stdin.end(input);
  const code = await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", resolve);
  });
  assert.equal(code, status, out + error);
  const result = JSON.parse(out);
  assert.equal(result.success, status === 0);
  return result;
}
try {
  mkdirSync(cwd);
  writeFileSync(join(cwd, "package.json"), '{"private":true}');
  writeFileSync(
    join(cwd, "offline.cjs"),
    'global.fetch = () => { throw Error("offline") };',
  );
  const archive = join(root, "sketchuml-" + manifest.version + ".tgz");
  npm(process.cwd(), "pack", "--silent", "--pack-destination", root);
  const install = [
    "install",
    "--no-audit",
    "--no-fund",
    "--prefer-offline",
    archive,
  ];
  npm(cwd, ...install, "--global", "--prefix", prefix);
  const installed = join(prefix, win ? "" : "lib", "node_modules", "sketchuml");
  console.log(
    "Archive bytes",
    statSync(archive).size,
    "Installed bytes",
    globSync("**/*", { cwd: installed }).reduce((n, f) => {
      const st = statSync(join(installed, f));
      return n + (st.isFile() ? st.size : 0);
    }, 0),
  );
  assert.equal((await run(["-v"])).version, manifest.version);
  assert.match((await run(["-h"])).help, /sketchuml/);
  assert.equal((await run(["-", "--check"])).mode, "check");
  assert.equal(
    (
      await run(
        ["-", "--check"],
        "@startuml\nA -> B\nbad syntax here\n@enduml",
        1,
      )
    ).error.code,
    "PLANTUML_SYNTAX_ERROR",
  );
  writeFileSync(join(cwd, "input.puml"), source);
  const exports = await Promise.allSettled(
    ["svg", "png", "excalidraw"].map((ext) =>
      run(["input.puml", "-o", "out." + ext]),
    ),
  );
  const failed = exports.find((result) => result.status === "rejected");
  if (failed) throw failed.reason;
  const read = (ext) => readFileSync(join(cwd, "out." + ext));
  assert.match(read("svg").toString(), /data:font\/woff2/);
  assert.equal(read("png").toString("ascii", 1, 4), "PNG");
  assert.equal(JSON.parse(read("excalidraw")).type, "excalidraw");
  assert.equal(
    (await run(["-", "-o", "out.svg"], source, 1)).error.code,
    "OUTPUT_EXISTS",
  );
  await run(["-", "-o", "out.svg", "-f"]);
  assert.ok(!existsSync(join(installed, ".cache")));
  const inline = execFileSync(
    process.execPath,
    [
      "--permission",
      "--allow-fs-read=*",
      "--allow-addons",
      "--allow-worker",
      join(installed, "dist/cli.mjs"),
      "--source",
      source,
      "--check",
      "--json",
    ],
    { cwd, encoding: "utf8" },
  );
  assert.equal(JSON.parse(inline).mode, "check");
  npm(cwd, ...install);
  const local = JSON.parse(
    npm(
      cwd,
      "exec",
      "--offline",
      "--",
      "sketchuml",
      "input.puml",
      "--check",
      "--json",
    ),
  );
  assert.equal(local.mode, "check");
  const apiCheck = execFileSync(
    process.execPath,
    [
      "--require=./offline.cjs",
      "--input-type=module",
      "-e",
      `import assert from "node:assert/strict";
       import { parsePlantUMLToExcalidraw, SketchUMLError } from "sketchuml";
       const res = await parsePlantUMLToExcalidraw(${JSON.stringify(source)}, { visual: "mixed" });
       assert.ok(res.elements.length > 0);
       assert.deepEqual(res.files, {});
       await assert.rejects(
         () => parsePlantUMLToExcalidraw("invalid"),
         (e) => e instanceof SketchUMLError && e.code === "INVALID_SOURCE"
       );
       console.log("OK");`,
    ],
    { cwd, encoding: "utf8" },
  );
  assert.equal(apiCheck.trim(), "OK");
  console.log("Local and global CLI and programmatic API passed");
} finally {
  rmSync(root, { recursive: true, force: true, maxRetries: 3 });
}
