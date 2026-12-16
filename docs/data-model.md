---
title: "Model invoice ownership"
description: "This example models an invoice and its line items. It explains how composition and multiplicity describe ownership and the number of related objects."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Model invoice ownership

This example models an invoice and its line items. It explains how composition and multiplicity describe ownership and the number of related objects.

## Render the starting point

```plantuml
@startuml
class Invoice
class InvoiceLine
Invoice "1" *-- "1..*" InvoiceLine : items
@enduml
```

![Model invoice ownership](/diagrams/recipe-data-model.png)

```sh
npm run render:diagram -- tests/corpus/class/invoice.puml --output data-model.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns"
```

## Check the model

The filled diamond belongs to Invoice. The 1 at that end says each line belongs to one invoice. The 1..* at the other end requires at least one line per invoice. This models ownership without specifying columns or database constraints.

## Adapt it

Allow a draft with no items by changing 1..* to 0..*. Check the label at the line end. Document separately whether deleting an invoice should delete its lines. The diagram does not configure database cascades.

See the [class guide](class.md) for a second example. For a manually annotated review copy, export [an editable scene](export.md).
