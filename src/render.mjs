import { readFileSync, writeFileSync } from "node:fs";
import { preparePlantUml, plantUml } from "./plantuml/render.mjs";
await preparePlantUml();
for (const name of ["class", "use-case", "sequence"]) {
  const dir = "examples/" + name;
  const source = readFileSync(dir + "/source.puml", "utf8");
  for (const format of ["svg", "png"])
    writeFileSync(dir + "/original." + format, plantUml(source, format));
}
