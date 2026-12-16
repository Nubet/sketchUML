---
title: "Activity diagrams"
description: "Use activities when the question is which step runs next after a decision."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Activity diagrams

Use activities when the question is which step runs next after a decision.

## Read the diagram

```plantuml
@startuml
start
:Validate cart;
if (Available?) then (yes)
:Reserve stock;
else (no)
:Notify buyer;
endif
stop
@enduml
```

![Activity diagrams](/diagrams/activity.png)

```sh
npm run render:diagram -- tests/corpus/activity/orders.puml --output activity.png
```

After validating the cart, the system checks availability. The `yes` branch reserves stock. The `no` branch notifies the buyer. Both branches rejoin at `endif`, so any step between `endif` and `stop` runs in either case.

## Repeat until valid

```plantuml
@startuml
start
repeat
:Request password;
repeat while (Invalid?) is (yes)
stop
@enduml
```

![Repeat until valid](/diagrams/activity-detail.png)

```sh
npm run render:diagram -- tests/corpus/activity/login.puml --output activity-detail.png
```

The request precedes the condition, so the password is requested at least once. The yes label belongs to the repeat path while the other path exits.

## Try a change

Insert `:Issue session;` immediately before `stop`. Verify the step is outside the repeated region. Keep semicolons on action lines.

> **Note** These examples exercise specific syntax in the local renderer. Check the [input limits](capabilities.md) before importing a larger model.

Continue with [state diagrams](state.md) or [compare visual styles](styling.md).
