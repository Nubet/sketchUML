import { globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname } from "node:path";
import { layoutDiagram } from "../tests/helpers/diagram.mjs";
import { openRenderer } from "../tests/helpers/browser.mjs";

const output = ".cache/migration-baseline";
mkdirSync(output, { recursive: true });
const renderer = await openRenderer();
const results = [];
try {
  for (const file of globSync("tests/corpus/*/*.puml").sort()) {
    const id = basename(dirname(file)) + "-" + basename(file, ".puml");
    const start = performance.now();
    const svg = await layoutDiagram(readFileSync(file, "utf8"));
    const layoutMs = performance.now() - start;
    const scene = await renderer.prepareScene({ svg });
    const result = await renderer.render({ svg });
    writeFileSync(`${output}/${id}.layout.svg`, svg);
    writeFileSync(`${output}/${id}.svg`, result.svg);
    writeFileSync(`${output}/${id}.png`, Buffer.from(result.png, "base64"));
    results.push({
      id,
      layoutMs,
      totalMs: performance.now() - start,
      elements: scene.length,
    });
  }
} finally {
  await renderer.close();
}
writeFileSync(
  `${output}/report.json`,
  JSON.stringify(
    { platform: process.platform, node: process.version, results },
    null,
    2,
  ),
);
console.log(`Captured ${results.length} diagrams in ${output}`);
