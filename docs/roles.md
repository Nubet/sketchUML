---
title: "Semantic coloring"
description: "SketchUML can color elements according to their role, such as a client, service or database. This page explains how those roles are inferred and why a particular element receives its color."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Semantic coloring

SketchUML can color elements according to their role, such as a client, service or database. This page explains how those roles are inferred and why a particular element receives its color.

## Read the light Classic palette

| Role | Fill / stroke | Example |
| --- | --- | --- |
| client | #d0ebff / #1971c2 | Customer actor |
| service | #e5dbff / #6741d9 | Orders API component |
| storage | #d3f9d8 / #2b8a3e | Order store database |
| external | #fff3bf / #e67700 | Payment provider cloud |
| boundary | #f1f3f5 / #868e96 | Package frame |
| error | #ffe3e3 / #c92a2a | Failed state |

```plantuml
@startuml
left to right direction
actor Customer
package Platform {
  component "Orders API" as Orders
  database "Order store" as Store
  component "Payment Failed" as Failure
}
cloud "Payment provider" as Provider
Customer --> Orders
Orders --> Store
Orders --> Provider
Provider --> Failure : rejected
@enduml
```

![Six roles including Platform and Payment Failed](/diagrams/roles.png)

Look for the gray Platform frame and the red Payment Failed component. Rename Payment Failed to Payment Review and compare the result. The component returns to service coloring while the rejected arrow still signals an error.

## Follow the decision order

The classifier in `src/semantic.ts` splits camel case and underscores for label matching. Failure words such as Failed, Rejected or Denied take precedence. The diagram family then determines which rules run.

- **State** maps Ready and Approved to storage, Pending and Idle to external, and other ordinary states to service. These names reuse colors. Ready does not imply a database.
- **Class** maps interfaces to client, abstract declarations to external and names containing Service, Controller, Manager or Factory to service. Other classes fall back to storage.
- **Other entities** check actors and client words first. Database, storage, folder, file and queue declarations indicate storage. Redis in a name can trigger storage, but Redis Adapter skips that name rule. A cloud or a name containing Stripe suggests external. The general fallback is service.
- **Use cases** with Manage or Retry can map to external. Browse and History can map to storage.
- **Frames and arrows** have additional rules in `src/geometry/paint.ts`. A package frame uses boundary coloring with reduced opacity. Dashed replies use neutral ink unless a failure rule wins. A message containing Rejected can turn red even when both participants are services.

## Check the limits of inference

![Nested package frames](/diagrams/component.png)

The outer package is painted independently of its children. A role override affects every matching element. There is no per-ID role flag. If the categories misrepresent the model, use uniform color and label the relationships explicitly.

For a simpler comparison, return to the four-element Orders model without the failure branch.

![Orders in uniform mode](/diagrams/orders-uniform.png)

```sh
npm run render:diagram -- docs/orders.puml --output uniform.png --uniform
```

Try [changing only storage](textures.md) before building a [custom palette](palettes.md).
