---
title: "From source code to UML"
description: "This walkthrough shows how to turn implementation details into an architecture diagram. It uses SketchUML's own rendering cache to demonstrate what to read, what to model and how to check the result."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# From source code to UML

This walkthrough shows how to turn implementation details into an architecture diagram. It uses SketchUML's own rendering cache to demonstrate what to read, what to model and how to check the result.

## Collect evidence

| Read | Verify |
| --- | --- |
| web/components/StyleControls.tsx | Which palette map update receives the new theme |
| web/lib/useRender.ts | Delay, cancellation and retention of the previous result |
| src/pipeline.mjs | Inputs to the layout and scene keys |
| src/geometry/paint.ts | Where the role becomes a fill and a stroke |

## Model the decision

```plantuml
@startuml
start
:Dequeue prepare request;
if (Aborted?) then (yes)
 :Reject request;
 stop
endif
if (Layout key changed?) then (yes)
 :Await layout
and store SVG;
else (no)
 :Reuse last layout SVG;
endif
if (Aborted?) then (yes)
 :Reject before
scene construction;
 stop
endif
if (Scene key changed?) then (yes)
 :Build and
retain scene;
else (no)
 :Reuse retained scene;
endif
:Return scene and
layout reuse flag;
stop
@enduml
```

![Cache decisions](/diagrams/architecture-cache.png)

Read the first decision with source and layout options held constant. The layout can be reused. The full style includes the changed role map, so the scene must be rebuilt. A scale-only change leaves both keys unchanged. Test these as two different cases.

## Render and verify

```sh
node scripts/render-diagram.mjs web/public/architecture/cache.puml --output cache.png --preset artist-light --visual crosshatch --scheme classic --font "Comic Shanns" --json
```

Compare each branch with the implementation. Check the abort path, arrow direction, labels and the return value. Use the [architecture trace](architecture.md) to review the worker boundary. If the code changes, inspect the diff for new calls, removed branches and changed keys before updating the UML. Commit the edited source with the regenerated image.
