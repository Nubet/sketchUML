export interface Diagnostic {
  code: "UNMATCHED_OVERRIDE" | "EMPTY_DIAGRAM";
  severity: "warning";
  message: string;
  elementId?: string;
  line?: number;
}
