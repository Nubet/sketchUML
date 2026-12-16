---
title: "Deployment diagrams"
description: "Show where an artifact runs and which network boundaries a request crosses."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Deployment diagrams

Show where an artifact runs and which network boundaries a request crosses.

## Read the diagram

```plantuml
@startuml
node Region {
node Cluster {
node Worker {
artifact "app.jar"
}
}
}
@enduml
```

![Deployment diagrams](/diagrams/deployment.png)

```sh
npm run render:diagram -- tests/corpus/deployment/cluster.puml --output deployment.png
```

Read the nested nodes from Region down through Cluster and Worker. The artifact is deployed to Worker. These boxes express containment, not traffic between hosts.

## Separate traffic from containment

```plantuml
@startuml
left to right direction
cloud Internet
node Gateway
Internet --> Gateway : TLS
@enduml
```

![Separate traffic from containment](/diagrams/deployment-detail.png)

```sh
npm run render:diagram -- tests/corpus/deployment/network.puml --output deployment-detail.png
```

The direction directive asks for horizontal layout. TLS labels a connection from Internet to Gateway. Declaring a cloud affects the role palette independently of the connection label.

## Try a change

Add node API and Gateway --> API : HTTP. Keep the two protocol labels on separate links. If a link crosses multiple boxes, try a separate network view.

> **Note** These examples exercise specific syntax in the local renderer. Check the [input limits](capabilities.md) before importing a larger model.

Continue with [component diagrams](component.md) or [compare visual styles](styling.md).
