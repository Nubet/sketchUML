import Editor, {
  loader,
  type BeforeMount,
  type OnMount,
} from "@monaco-editor/react";
import { useEffect, useState } from "react";
import type { Failure } from "../lib/contract";
loader.config({ paths: { vs: "/vs" } });
const setup: BeforeMount = (m) => {
  if (
    m.languages.getLanguages().some((l: { id: string }) => l.id === "plantuml")
  )
    return;
  m.languages.register({ id: "plantuml", extensions: [".puml"] });
  m.languages.setMonarchTokensProvider("plantuml", {
    tokenizer: {
      root: [
        [/'[^\n]*/, "comment"],
        [/@(?:start|end)uml/, "directive"],
        [/"[^"]*"/, "string"],
        [
          /\b(?:class|actor|participant|database|interface|enum|package|object|node|component|usecase|activate|deactivate|alt|else|loop|opt|par|end|if|then|endif|start|stop|as|note|over|return|state|title|skinparam|hide|footbox|autonumber)\b/i,
          "keyword",
        ],
        [/[<|o*]*[-.]+[>|o*]*/, "arrow"],
        [/:.*/, "message"],
        [/[A-Z]\w*/, "entity"],
      ],
    },
  });
  for (const dark of [false, true])
    m.editor.defineTheme(dark ? "sketch-dark" : "sketch", {
      base: dark ? "vs-dark" : "vs",
      inherit: true,
      rules: [
        { token: "directive", foreground: dark ? "C4A4FF" : "8848BF" },
        { token: "keyword", foreground: dark ? "AFA2FF" : "7142BB" },
        { token: "entity", foreground: dark ? "89B9FF" : "2259A7" },
        { token: "arrow", foreground: dark ? "FF9F85" : "C6453C" },
        { token: "message", foreground: dark ? "84D7BA" : "16735B" },
        { token: "comment", foreground: "87909C", fontStyle: "italic" },
      ],
      colors: {
        "editor.background": dark ? "#191A21" : "#FFFFFF",
        "editorLineNumber.foreground": dark ? "#767B89" : "#9A9FAB",
        "editor.lineHighlightBackground": dark ? "#232530" : "#F6F6FB",
        "editor.lineHighlightBorder": "#00000000",
        "editorGutter.background": dark ? "#191A21" : "#FFFFFF",
      },
    });
};
type Mounted = Parameters<OnMount>;
export default function Source({
  source,
  dark,
  change,
  failure,
  cursor,
  jump,
}: {
  jump: React.RefObject<(() => void) | null>;
  source: string;
  dark: boolean;
  change: (s: string) => void;
  failure?: Failure;
  cursor: (s: string) => void;
}) {
  const [mounted, setMounted] = useState<Mounted>();
  useEffect(() => {
    if (!mounted) return;
    const [editor, m] = mounted;
    const model = editor.getModel();
    if (!model) return;
    const line =
      failure?.line && failure.line <= model.getLineCount()
        ? failure.line
        : undefined;
    jump.current = line
      ? () => {
          editor.focus();
          editor.setPosition({ lineNumber: line, column: 1 });
          editor.revealLineInCenter(line);
        }
      : null;
    m.editor.setModelMarkers(
      model,
      "plantuml",
      line
        ? [
            {
              startLineNumber: line,
              endLineNumber: line,
              startColumn: 1,
              endColumn: model.getLineMaxColumn(line),
              message: failure!.error,
              severity: m.MarkerSeverity.Error,
            },
          ]
        : [],
    );
    if (line) editor.revealLineInCenterIfOutsideViewport(line);
  }, [failure, mounted, jump]);
  return (
    <Editor
      beforeMount={setup}
      onMount={(editor, m) => {
        setMounted([editor, m]);
        editor.onDidChangeCursorPosition(({ position: p }) =>
          cursor("Ln " + p.lineNumber + ", Col " + p.column),
        );
        document.fonts.ready.then(() => m.editor.remeasureFonts());
      }}
      language="plantuml"
      theme={dark ? "sketch-dark" : "sketch"}
      value={source}
      onChange={(s) => change(s ?? "")}
      options={{
        minimap: { enabled: false },
        fontFamily: "JetBrains Mono, monospace",
        fontSize: 14,
        lineHeight: 25,
        padding: { top: 18 },
        lineNumbersMinChars: 3,
        glyphMargin: false,
        folding: false,
        lineDecorationsWidth: 18,
        scrollBeyondLastLine: false,
        automaticLayout: true,
        overviewRulerLanes: 0,
        renderLineHighlight: "line",
        hideCursorInOverviewRuler: true,
        wordWrap: "on",
        quickSuggestions: false,
        tabSize: 2,
      }}
    />
  );
}
