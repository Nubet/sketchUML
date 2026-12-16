---
title: "Document authentication"
description: "This example follows a login request from the user through a portal to an authentication service. It provides a starting point for adding successful and failed login paths."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Document authentication

This example follows a login request from the user through a portal to an authentication service. It provides a starting point for adding successful and failed login paths.

## Render the starting point

```plantuml
@startuml
actor User
User -> Portal : login
Portal -> Auth : verify
Auth --> Portal : token
Portal --> User : OK
@enduml
```

![Document authentication](/diagrams/recipe-login-flow.png)

```sh
npm run render:diagram -- tests/corpus/sequence/signin.puml --output login-flow.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns"
```

## Check the model

Portal receives the login and delegates verification to Auth. The token returns to Portal. The final OK reaches User. This drawing makes no claim about token storage, session lifetime or transport.

## Adapt it

Replace the last two messages with an alt valid branch containing the original replies and an else denied branch with Auth --> Portal : denied and Portal --> User : retry. Close with end. Inspect both return paths and keep credentials out of the source.

See the [sequence guide](sequence.md) for a second example. For a manually annotated review copy, export [an editable scene](export.md).
