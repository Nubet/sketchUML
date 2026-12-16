---
title: "Component diagrams"
description: "Map responsibilities and contracts between parts of an application."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Component diagrams

Map responsibilities and contracts between parts of an application.

## Read the diagram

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

![Component diagrams](/diagrams/component.png)

```sh
npm run render:diagram -- tests/corpus/component/layers.puml --output component.png
```

Platform contains Gateway and a nested Core. Users and Orders belong to Core. Both arrows start at Gateway, so the picture records dependencies without implying call order.

## Name an interface

```plantuml
@startuml
interface "Payment API" as Pay
[Checkout] ..> Pay
Pay - [Bank]
@enduml
```

![Name an interface](/diagrams/component-detail.png)

```sh
npm run render:diagram -- tests/corpus/component/ports.puml --output component-detail.png
```

Pay is a stable alias. Checkout depends on the displayed Payment API while the line to Bank associates the provider with the interface. A plain line does not specify a request direction.

## Try a change

Rename Payment API without changing Pay. Add a second consumer with [Refunds] ..> Pay. Verify both arrows end at the same interface.

> **Note** These examples exercise specific syntax in the local renderer. Check the [input limits](capabilities.md) before importing a larger model.

Continue with [deployment diagrams](deployment.md) or [compare visual styles](styling.md).
