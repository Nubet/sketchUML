import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";

const jar = resolve(import.meta.dirname, "../../.cache/plantuml.jar");
const version = "1.2026.10";
const digest =
  "71972b58fe9208a78bbed614c806042b8404ca5f24022581d986bd9a1cc9463e";
export async function preparePlantUml() {
  mkdirSync(dirname(jar), { recursive: true });
  if (!existsSync(jar)) {
    const response = await fetch(
      `https://repo.maven.apache.org/maven2/net/sourceforge/plantuml/plantuml/${version}/plantuml-${version}.jar`,
    );
    if (!response.ok) throw Error(response.statusText);
    writeFileSync(jar, Buffer.from(await response.arrayBuffer()));
  }
  if (createHash("sha256").update(readFileSync(jar)).digest("hex") !== digest)
    throw Error("Invalid PlantUML jar");
}
// Keep source line numbers stable for syntax diagnostics and SVG ownership.
export function layoutOptions(style = {}) {
  const options = [];
  if (style.hierarchy)
    options.push(
      "-SpackageFontSize=17",
      "-SrectangleFontSize=17",
      "-SnodeFontSize=17",
    );
  const spacing =
    style.spacing === "wide"
      ? [60, 85, 12]
      : style.spacing === "compact"
        ? [25, 40, 4]
        : style.spacing === "normal"
          ? [38, 65, 7]
          : null;
  if (spacing) {
    const [nodes, ranks, padding] = spacing;
    options.push(
      "-Snodesep=" + nodes,
      "-Sranksep=" + ranks,
      "-Spadding=" + padding,
      "-SsequenceMessageSpacing=" + padding,
    );
  }
  if (style.routing === "polyline") options.push("-Slinetype=polyline");
  return options;
}
export function plantUml(input, format, options = []) {
  return execFileSync(
    "java",
    [
      "-Xmx384m",
      "-Djava.awt.headless=true",
      "-jar",
      jar,
      "-pipe",
      "-charset",
      "UTF-8",
      "-nometadata",
      ...options,
      "-t" + format,
    ],
    {
      input,
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 20000,
      maxBuffer: 16000000,
      env: { ...process.env, PLANTUML_SECURITY_PROFILE: "SANDBOX" },
    },
  );
}
