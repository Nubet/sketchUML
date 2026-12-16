---
title: "Map a service boundary"
description: "This example maps a gateway and the internal services it depends on. Use it as a starting point for documenting the boundaries between parts of an application."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Map a service boundary

This example maps a gateway and the internal services it depends on. Use it as a starting point for documenting the boundaries between parts of an application.

## Render the starting point

```plantuml
@startuml
package Platform {
package Core {
[Users]
[Orders]
}
[Gateway] --> [Users]
[Gateway] --> [Orders]
}
@enduml
```

![Map a service boundary](/diagrams/recipe-service-map.png)

```sh
npm run render:diagram -- tests/corpus/component/layers.puml --output service-map.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns"
```

## Check the model

Start at Gateway. Both links cross into Core, while the parent Platform groups all three components. Readers can identify the entry point even if layout changes.

## Adapt it

Add [Gateway] --> [Reports] and declare [Reports] inside Core. Check that the added node appears inside the nested boundary. If the view becomes crowded, give Reports its own diagram and keep only its public interface here.

See the [component guide](component.md) for a second example. For a manually annotated review copy, export [an editable scene](export.md).
