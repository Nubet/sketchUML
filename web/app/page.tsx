import { readFileSync } from "node:fs";
import { defaultPreset, presentationDefaults } from "../../src/styles";
import Workspace from "../components/Workspace";
import { excalidrawPreset } from "../../src/config";
const sources = [
  ["Class", "class/checkout"],
  ["Use Case", "use-case/library"],
  ["Sequence", "sequence/payment"],
  ["Activity", "activity/orders"],
  ["State Machine", "state/order"],
  ["Component", "component/layers"],
  ["Deployment", "deployment/cluster"],
  ["Object", "object/user"],
];
export default function Page() {
  const examples = sources.map(([name, file]) => ({
    name,
    source: readFileSync("../tests/corpus/" + file + ".puml", "utf8"),
  }));
  const { export: output } = excalidrawPreset;
  return (
    <Workspace
      examples={examples}
      defaults={{
        scale: output.pngScale as 2,
        transparent: !output.background,
        presetId: defaultPreset.id,
        style: { ...defaultPreset.style, ...presentationDefaults },
      }}
    />
  );
}
