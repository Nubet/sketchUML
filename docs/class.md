---
title: "Class diagrams"
description: "Describe types and dependencies before tracking any individual objects."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Class diagrams

Describe types and dependencies before tracking any individual objects.

## Read the diagram

```plantuml
@startuml
class Cart
Cart --> Coupon
Cart --> Product
Cart --> Price
Product --> Price
Coupon ..> Price
@enduml
```

![Class diagrams](/diagrams/class.png)

```sh
npm run render:diagram -- tests/corpus/class/checkout.puml --output class.png
```

Cart points to three types. Follow Product and Coupon to the shared Price type. A dotted dependency from Coupon carries a different meaning from the solid navigable association from Product.

## Generic repository

```plantuml
@startuml
interface Repository<T> {
+find(id: UUID): T
}
class Customer
Repository ..> Customer
@enduml
```

![Generic repository](/diagrams/class-detail.png)

```sh
npm run render:diagram -- tests/corpus/class/repository.puml --output class-detail.png
```

The angle brackets belong to the interface name. The plus sign makes find public. UUID is the argument type and T the return type. The dependency points from the repository to Customer. It does not bind T automatically.

## Try a change

Add a second operation inside the braces. Check that the compartment grows without covering the dependency. Use a short alias for a long display name.

> **Note** These examples exercise specific syntax in the local renderer. Check the [input limits](capabilities.md) before importing a larger model.

Continue with [object diagrams](object.md) or [compare visual styles](styling.md).
