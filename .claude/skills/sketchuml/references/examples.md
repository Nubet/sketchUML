# Examples

For a call flow, use real method names and return values. This example follows
`scripts/render-diagram.mjs` and `src/diagram.mjs` in SketchUML:

```plantuml
@startuml
participant CLI
participant Diagram
participant PlantUML
participant Renderer
CLI -> Diagram: layoutDiagram(source)
Diagram -> PlantUML: plantUml(source, "svg")
PlantUML --> Diagram: SVG bytes
Diagram --> CLI: layout SVG
CLI -> Diagram: exportDiagram(renderer, svg, settings)
Diagram -> Renderer: render()
Renderer --> Diagram: SVG and PNG
Diagram --> CLI: SVG and PNG
@enduml
```

For class relationships, see `examples/class/source.puml` in the SketchUML
checkout. For actor goals, see `examples/use-case/source.puml`.
