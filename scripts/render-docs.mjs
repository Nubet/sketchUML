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
render("sequence", "examples/sequence/source.puml");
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
for (const [family, file] of Object.entries({
  activity: "orders",
  class: "checkout",
  state: "order",
  "use-case": "library",
  deployment: "cluster",
  object: "user",
  component: "layers",
}))
  render(family, "tests/corpus/" + family + "/" + file + ".puml");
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
