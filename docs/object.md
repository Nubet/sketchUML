---
title: "Object diagrams"
description: "Illustrate a concrete snapshot when type definitions alone cannot explain a relationship."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Object diagrams

Illustrate a concrete snapshot when type definitions alone cannot explain a relationship.

## Read the diagram

```plantuml
@startuml
object "anna : User" as A {
id = 42
name = Anna
}
object team
team o-- A
@enduml
```

![Object diagrams](/diagrams/object.png)

```sh
npm run render:diagram -- tests/corpus/object/user.puml --output object.png
```

Anna is an instance with two values. The quoted label is what the reader sees and A is the identifier used by the link. The hollow aggregation diamond is on the team side.

## Composition

```plantuml
@startuml
object cart
object item
cart *-- item
@enduml
```

![Composition](/diagrams/object-detail.png)

```sh
npm run render:diagram -- tests/corpus/object/basket.puml --output object-detail.png
```

The filled diamond on cart expresses ownership of item in this model. A snapshot only shows the relationship at one point in time. It cannot describe removal or reassignment.

## Try a change

Add object secondItem and cart *-- secondItem. Check both diamonds sit at cart. Move to a class diagram if the requirement is a reusable multiplicity constraint.

> **Note** These examples exercise specific syntax in the local renderer. Check the [input limits](capabilities.md) before importing a larger model.

Continue with [class diagrams](class.md) or [compare visual styles](styling.md).
