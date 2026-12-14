import type { Result } from "./contract";
export function pngBlob(result: Result) {
  return new Blob([Uint8Array.from(atob(result.png), (c) => c.charCodeAt(0))], {
    type: "image/png",
  });
}
export function download(result: Result, format: "svg" | "png") {
  const a = document.createElement("a");
  a.download = "diagram." + format;
  a.href = URL.createObjectURL(
    format === "svg"
      ? new Blob([result.svg], { type: "image/svg+xml" })
      : pngBlob(result),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
