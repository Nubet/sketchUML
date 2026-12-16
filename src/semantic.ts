export const roleColors = {
  client: ["#d0ebff", "#1971c2"],
  service: ["#e5dbff", "#6741d9"],
  storage: ["#d3f9d8", "#2b8a3e"],
  external: ["#fff3bf", "#e67700"],
  boundary: ["#f1f3f5", "#868e96"],
  error: ["#ffe3e3", "#c92a2a"],
} as const;
export type Role = keyof typeof roleColors;
export type RolePalette = Partial<Record<Role, readonly [string, string]>>;
export const roles = Object.keys(roleColors) as Role[];
export function validPalette(value: unknown): value is RolePalette {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([role, pair]) =>
        Object.hasOwn(roleColors, role) &&
        Array.isArray(pair) &&
        pair.length === 2 &&
        pair.every((c) => typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c)),
    )
  );
}

export function classify(type: string, name: string, declaration = ""): Role {
  const label = name.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ");
  const kind = declaration.trim().split(/\s/)[0]?.toLowerCase();
  if (
    /\b(failed|failure|error|rejected|denied|invalid|cancelled)\b/i.test(label)
  )
    return "error";
  if (type === "STATE") {
    if (/\b(complete[d]?|success|done|ready|approved|succeeded)\b/i.test(label))
      return "storage";
    if (/\b(pending|waiting|awaiting|queued|idle)\b/i.test(label))
      return "external";
    return "service";
  }
  if (type === "CLASS") {
    if (kind === "interface" || /<<interface>>/i.test(declaration))
      return "client";
    if (kind === "abstract") return "external";
    if (/service|controller|manager|factory/i.test(name + declaration))
      return "service";
    return "storage";
  }
  if (
    kind === "actor" ||
    /\b(client|frontend|browser|react native|next\.js|dashboard[s]?|user)\b/i.test(
      label,
    )
  )
    return "client";
  if (
    ["database", "storage", "folder", "file", "queue"].includes(kind) ||
    (/\b(postgres(?:ql)?|rocksdb|rustfs|redis|volume|database|s3|bucket)\b/i.test(
      label,
    ) &&
      !/adapter/i.test(label))
  )
    return "storage";
  if (
    kind === "cloud" ||
    /\b(external|supabase|oauth|third party|stripe)\b/i.test(label)
  )
    return "external";
  if (kind === "node" || kind === "device") return "client";
  if (kind === "usecase" || kind?.startsWith("(")) {
    if (/retry|admin|manage/i.test(label)) return "external";
    if (/browse|history|catalog|metadata/i.test(label)) return "storage";
  }
  return "service";
}
