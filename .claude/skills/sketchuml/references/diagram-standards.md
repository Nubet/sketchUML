# Diagram standards

- Answer one question per diagram. Use classes for structure, sequences for ordered
  calls, activities for decisions and use cases for actor goals.
- Match project names and terminology. Trace arrows to code or explicit requirements.
  Show multiplicities only when supported. Distinguish proposals from implemented behavior.
- Keep labels short. Use aliases for long names and group related participants.
  Split dense diagrams by responsibility rather than hiding relevant branches.
- Use one UTF-8 `@startuml` to `@enduml` block per file (32 KiB maximum).
  Inline definitions; avoid directives, remote resources, images and URLs.
- Prefer `architect` for straight lines, `artist` for a light sketch and `cartoonist`
  for rougher strokes. Append `-light` or `-dark`. Default to `artist-light`.
