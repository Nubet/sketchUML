---
title: "Use case diagrams"
description: "Describe which goals each actor can pursue without specifying an implementation."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Use case diagrams

Describe which goals each actor can pursue without specifying an implementation.

## Read the diagram

```plantuml
@startuml
left to right direction
actor Reader
Reader -- (Find)
Reader -- (Borrow)
Reader -- (Return)
Reader -- (Renew)
@enduml
```

![Use case diagrams](/diagrams/use-case.png)

```sh
npm run render:diagram -- tests/corpus/use-case/library.puml --output use-case.png
```

Reader connects to four independent goals. Parentheses declare use cases. Vertical placement does not imply that finding a book must precede returning it.

## Specialized actors

```plantuml
@startuml
actor Admin
actor User
User <|-- Admin
Admin -- (Manage permissions)
@enduml
```

![Specialized actors](/diagrams/use-case-detail.png)

```sh
npm run render:diagram -- tests/corpus/use-case/roles.puml --output use-case-detail.png
```

The triangle points to the general actor User. Admin specializes User and connects directly to Manage permissions. This documents intent and does not implement authorization.

## Try a change

Add User -- (View profile). Keep Manage permissions associated only with Admin. Use a sequence diagram for the permission check itself.

> **Note** These examples exercise specific syntax in the local renderer. Check the [input limits](capabilities.md) before importing a larger model.

Continue with [sequence diagrams](sequence.md) or [compare visual styles](styling.md).
