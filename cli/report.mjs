export function createReporter(args) {
  const end = args.indexOf("--");
  const json = (end < 0 ? args : args.slice(0, end)).includes("--json");
  return {
    json,
    report(result, text) {
      console.log(json ? JSON.stringify({ success: true, ...result }) : text);
    },
    warn(message) {
      console.error(`SketchUML: ${message}`);
    },
    failure(code, error) {
      if (!json) {
        console.error(`SketchUML: ${error.message}`);
        return;
      }
      console.log(
        JSON.stringify({
          success: false,
          error: { code, line: error.line, message: error.message },
          warnings: error.warnings ?? [],
        }),
      );
    },
  };
}
