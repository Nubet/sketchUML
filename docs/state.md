---
title: "State diagrams"
description: "Track the lifecycle of one entity across events. Each named node describes a condition that can persist."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# State diagrams

Track the lifecycle of one entity across events. Each named node describes a condition that can persist.

## Read the diagram

```plantuml
@startuml
[*] --> Draft
Draft --> Paid : payment
Paid --> [*]
@enduml
```

![State diagrams](/diagrams/state.png)

```sh
npm run render:diagram -- tests/corpus/state/order.puml --output state.png
```

The incoming marker enters Draft. Payment is an event on the transition to Paid. The outgoing marker ends the lifecycle. A terminal marker and an initial marker share the same spelling.

## Recovery and self-transitions

```plantuml
@startuml
[*] --> Online
Online --> Offline : timeout
Offline --> Online : reconnect
Offline --> Offline : retry
@enduml
```

![Recovery and self-transitions](/diagrams/state-detail.png)

```sh
npm run render:diagram -- tests/corpus/state/retry.puml --output state-detail.png
```

A timeout leaves Online. Retry returns to Offline while reconnect restores Online. There is no final state because the connection can cycle indefinitely.

## Try a change

Add Offline --> Failed : exhausted and Failed --> [*]. Check that retry still targets Offline. Failed also exercises the error color rule.

> **Note** These examples exercise specific syntax in the local renderer. Check the [input limits](capabilities.md) before importing a larger model.

Continue with [activity diagrams](activity.md) or [compare visual styles](styling.md).
