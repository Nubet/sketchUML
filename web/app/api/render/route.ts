import { isStyle } from "../../../../src/styles";
import { render } from "../../../server/render";
import { maxBytes, sourceError } from "../../../../src/plantuml/source";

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
    const { source, scale, transparent, style, presetId } = JSON.parse(
      Buffer.concat(chunks).toString(),
    );
    const issue = sourceError(source);
    if (issue) return fail(issue.message, issue.tooLarge ? 413 : 400);
    if (
      ![1, 2, 3].includes(scale) ||
      typeof transparent !== "boolean" ||
      !isStyle(style)
    )
      return fail("Invalid settings");
    const result = await render(
      { source, scale, transparent, style, presetId },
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
