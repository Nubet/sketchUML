import { render } from "../../../server/render";
import { maxBytes } from "../../../lib/contract";

export async function POST(request: Request) {
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(
      request.headers.get("host") ?? "",
    )
  )
    return fail("Use a loopback address", 403);
  const origin = request.headers.get("origin");
  if (
    origin &&
    origin !== "http://" + request.headers.get("host") &&
    origin !== "https://" + request.headers.get("host")
  )
    return fail("Invalid origin", 403);
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    !request.body
  )
    return fail("Expected JSON");
  try {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((size += value.length) > maxBytes * 2) {
        await reader.cancel();
        return fail("Request too large", 413);
      }
      chunks.push(value);
    }
    const { source, scale, transparent, roughness, stroke } = JSON.parse(
      Buffer.concat(chunks).toString(),
    );
    if (typeof source !== "string" || Buffer.byteLength(source) > maxBytes)
      return fail("Source must be at most 32 KiB", 413);
    if (
      ![1, 2, 3].includes(scale) ||
      typeof transparent !== "boolean" ||
      ![0, 0.5, 1, 1.5, 2].includes(roughness) ||
      ![1, 2, 3].includes(stroke)
    )
      return fail("Invalid settings");
    if (
      !/^\s*@startuml\b[\s\S]*@enduml\s*$/i.test(source) ||
      (source.match(/@(?:start|end)\w+/gi) ?? []).length !== 2
    )
      return fail("Enter one diagram between @startuml and @enduml.");
    if (
      /^\s*!|%\w+\s*\(|<img[: ]|<image[: ]|(?:https?|file|ftp):|^\s*skinparam\s+(?:path|dotExecutable)/im.test(
        source,
      )
    )
      return fail("External resources and preprocessing are disabled.");
    const result = await render(
      { source, scale, transparent, roughness, stroke },
      request.signal,
    );
    return Response.json(result, {
      status: "error" in result ? 422 : 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return fail("Invalid render request.");
  }
}
