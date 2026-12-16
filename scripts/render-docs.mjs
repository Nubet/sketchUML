import { execFileSync } from "node:child_process";
import { choices } from "./diagram-options.mjs";
function render(name, source, ...flags) {
  execFileSync(
    process.execPath,
    [
      "scripts/render-diagram.mjs",
      source,
      "--output",
      "web/public/diagrams/" + name + ".png",
      ...flags,
    ],
    { stdio: "inherit" },
  );
}
import sources from "../docs/diagram-sources.json" with { type: "json" };
for (const [name, path] of Object.entries(sources))
  render(name, path + ".puml");
for (const look of choices.visual)
  render(look, "docs/orders.puml", "--visual", look);
for (const scheme of choices.scheme)
  render(
    "palette-" + scheme,
    "docs/orders.puml",
    "--visual",
    "soft",
    "--scheme",
    scheme,
  );
const architectureStyle = [
  "--preset",
  "artist-light",
  "--visual",
  "crosshatch",
  "--scheme",
  "classic",
  "--font",
  "Comic Shanns",
];
for (const name of ["browser", "node", "geometry", "cache"])
  render(
    "architecture-" + name,
    "web/public/architecture/" + name + ".puml",
    ...architectureStyle,
  );

import variants from "../docs/looks.json" with { type: "json" };
for (const [id, flags] of Object.entries(variants))
  render("orders-" + id, "docs/orders.puml", ...flags);

import recipes from "../docs/recipes.json" with { type: "json" };
for (const [id, file] of Object.entries(recipes))
  render("recipe-" + id, file, ...architectureStyle);
