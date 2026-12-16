import { readFileSync } from "node:fs";
import navigation from "../../../../docs/navigation.json";
export const dynamic = "force-static";
export function GET() {
  return Response.json(
    Object.fromEntries(
      navigation.pages.map(({ slug, file }) => [
        slug,
        readFileSync("../docs/" + file, "utf8")
          .replace(/^---[\s\S]*?---/, "")
          .replace(/\s+/g, " "),
      ]),
    ),
  );
}
