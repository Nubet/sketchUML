import type { Result } from "./contract";
export function pngBlob(result: Result) {
  return result.export("png");
}
export async function download(
  result: Result,
  format: "svg" | "png" | "excalidraw",
) {
  const a = document.createElement("a");
  a.download = "diagram." + format;
  a.href = URL.createObjectURL(await result.export(format));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
