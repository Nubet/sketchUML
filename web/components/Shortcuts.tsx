import { Keyboard } from "lucide-react";
const bindings = [
  ["Render", "Ctrl / ⌘ Enter"],
  ["Open .puml", "Ctrl / ⌘ O"],
  ["Resize divider", "← →"],
  ["Close menu", "Esc"],
];
const preview = [
  ["Zoom in / out", "+ / −"],
  ["Fit diagram", "0"],
  ["Actual size", "1"],
  ["Fullscreen", "F"],
];
export default function Shortcuts() {
  return (
    <details className="shortcuts" name="tools">
      <summary aria-label="Keyboard shortcuts" title="Keyboard shortcuts">
        <Keyboard />
      </summary>
      <div className="menu right">
        {(
          [
            ["Workspace", bindings],
            ["With preview focused", preview],
          ] as const
        ).map(([label, rows]) => (
          <div key={label}>
            <b>{label}</b>
            {rows.map(([action, key]) => (
              <div className="binding" key={action}>
                {action}
                <kbd>{key}</kbd>
              </div>
            ))}
          </div>
        ))}
      </div>
    </details>
  );
}
