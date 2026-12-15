export const maxBytes = 32768;

export function sourceError(source: unknown) {
  if (
    typeof source !== "string" ||
    new TextEncoder().encode(source).length > maxBytes
  )
    return { message: "Source must be at most 32 KiB", tooLarge: true };
  if (
    !/^\s*@startuml\b[\s\S]*@enduml\s*$/i.test(source) ||
    (source.match(/@(?:start|end)\w+/gi) ?? []).length !== 2
  )
    return { message: "Enter one diagram between @startuml and @enduml." };
  if (
    /^\s*!|%\w+\s*\(|<img[: ]|<image[: ]|(?:https?|file|ftp):|^\s*skinparam\s+(?:path|dotExecutable)/im.test(
      source,
    )
  )
    return { message: "External resources and preprocessing are disabled." };
}
