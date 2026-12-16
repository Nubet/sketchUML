---
title: "Sequence diagrams"
description: "Show who sends a message and when the reply arrives. Read time from top to bottom."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Sequence diagrams

Show who sends a message and when the reply arrives. Read time from top to bottom.

## Read the diagram

```plantuml
@startuml
participant Customer
participant Store
participant Bank
Customer -> Store : Place order
activate Store
Store -> Bank : Verify payment
Bank --> Store : Approved
Store --> Customer : Confirm order
deactivate Store
@enduml
```

![Sequence diagrams](/diagrams/sequence.png)

```sh
npm run render:diagram -- examples/sequence/source.puml --output sequence.png
```

Store stays active while Bank checks payment. The dashed return arrows describe replies. Activation marks the period of work, not a separate participant.

## Retries and alternative outcomes

```plantuml
@startuml
loop 3 attempts
Client -> Service : reserve
alt unavailable
Service --> Client : retry
else accepted
Service --> Client : id
end
end
@enduml
```

![Retries and alternative outcomes](/diagrams/sequence-detail.png)

```sh
npm run render:diagram -- tests/corpus/sequence/retry.puml --output sequence-detail.png
```

The loop contains both outcomes. The first `end` closes `alt` and the second closes `loop`. The label `3 attempts` describes the intended retry limit. It does not enforce that limit or stop the loop on success.

## Try a change

Move `Service --> Client : id` below the second `end`. The diagram now shows the service returning an ID even if every attempt fails. Move the reply back inside `else accepted` to show that only successful requests receive an ID.

> **Note** These examples exercise specific syntax in the local renderer. Check the [input limits](capabilities.md) before importing a larger model.

Continue with [activity diagrams](activity.md) or [compare visual styles](styling.md).
