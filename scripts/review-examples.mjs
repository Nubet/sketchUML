import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { preparePlantUml, plantUml } from "../tests/helpers/jvm.mjs";
import { openRenderer } from "../tests/helpers/browser.mjs";
await preparePlantUml();
const renderer = await openRenderer();
try {
  for (const name of [
    "class",
    "use-case",
    "sequence",
    "fulfillment",
    "portal",
    "checkout",
  ]) {
    const dir = "examples/" + name;
    const source = readFileSync(dir + "/source.puml", "utf8");
    for (const format of ["svg", "png"])
      writeFileSync(dir + "/original." + format, plantUml(source, format));
    const inputs = {
      sketch: { svg: readFileSync(dir + "/original.svg", "utf8") },
    };
    if (existsSync(dir + "/reference.mmd"))
      inputs.reference = {
        mermaid: readFileSync(dir + "/reference.mmd", "utf8"),
      };
    for (const [kind, input] of Object.entries(inputs)) {
      console.log(name, kind);
      const { svg, png } = await renderer.render(input);
      writeFileSync(dir + "/" + kind + ".svg", svg);
      writeFileSync(dir + "/" + kind + ".png", Buffer.from(png, "base64"));
    }
  }
} finally {
  await renderer.close();
}
