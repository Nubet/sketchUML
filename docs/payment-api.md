---
title: "Trace an API call"
description: "This example follows a payment authorization from a client through a bank to a ledger. It shows how nested calls and replies establish the order of work."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Trace an API call

This example follows a payment authorization from a client through a bank to a ledger. It shows how nested calls and replies establish the order of work.

## Render the starting point

```plantuml
@startuml
Client -> Bank ++ : authorize
Bank -> Ledger ++ : debit
Ledger --> Bank -- : posted
Bank --> Client -- : approved
@enduml
```

![Trace an API call](/diagrams/recipe-payment-api.png)

```sh
npm run render:diagram -- tests/corpus/sequence/payment.puml --output payment-api.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns"
```

## Check the model

The ++ markers activate Bank and then Ledger. The two -- markers end activations as replies travel back. A successful response should appear only after the ledger acknowledges the posting.

## Adapt it

Replace posted with rejected and inspect the reply. The client still sees approved. Add an alt fragment before using the diagram for a failure review. Trace each branch independently to prevent a false success path.

See the [sequence guide](sequence.md) for a second example. For a manually annotated review copy, export [an editable scene](export.md).
