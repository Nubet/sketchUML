const scale = 1.75;
const ink = "#1e1e1e";
const measure = document.createElement("canvas").getContext("2d");

function label(node, x, y) {
  const text = node.textContent.replaceAll("\u00a0", " ");
  const size = Number(node.getAttribute("font-size"));
  const fontSize = size >= 14 ? 20 : 16;
  measure.font = fontSize + "px Excalifont";
  const width = measure.measureText(text).width;
  const span = Number(node.getAttribute("textLength")) * scale || width;
  return {
    type: "text",
    text,
    fontSize,
    x: x + (span - width) / 2,
    y: y - fontSize * 1.02,
    strokeColor: ink,
  };
}

function line(points, node, closed = false) {
  const [x, y] = points[0];
  if (closed) points.push(points[0]);
  return {
    type: "line",
    x: x * scale,
    y: y * scale,
    points: points.map(([a, b]) => [(a - x) * scale, (b - y) * scale]),
    strokeStyle: node.style.strokeDasharray ? "dashed" : "solid",
    strokeWidth: node.localName === "line" && !node.closest(".message") ? 1 : 2,
    roundness: null,
    ...(closed
      ? {
          roughness: 0.35,
          backgroundColor:
            node.getAttribute("fill") === "none" ? "transparent" : ink,
          fillStyle: "solid",
        }
      : {}),
  };
}

// Each move starts a separate stroke, including the limbs of actors.
function paths(node) {
  return node
    .getAttribute("d")
    .split(/(?=M)/)
    .map((d) => {
      const path = node.cloneNode();
      path.setAttribute("d", d);
      const length = path.getTotalLength();
      const end = path.getPointAtLength(length);
      const start = path.getPointAtLength(0);
      const count =
        length - Math.hypot(end.x - start.x, end.y - start.y) < 0.01
          ? 1
          : Math.ceil(length / 12);
      return line(
        Array.from({ length: count + 1 }, (_, i) => {
          const p = path.getPointAtLength((length * i) / count);
          return [p.x, p.y];
        }),
        node,
      );
    });
}

export function adapt(svg) {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  if (doc.querySelector("parsererror,[transform],image,use,foreignObject"))
    throw Error("Unsupported SVG geometry");
  const elements = [];
  for (const node of doc.querySelectorAll(
    "rect,ellipse,text,path,line,polygon",
  )) {
    if (node.closest("defs") || node.getAttribute("fill-opacity") === "0")
      continue;
    const n = (key) => Number(node.getAttribute(key));
    const s = (key) => n(key) * scale;
    const x = s("x"),
      y = s("y");
    switch (node.localName) {
      case "rect":
        elements.push({
          type: "rectangle",
          x,
          y,
          width: s("width"),
          height: s("height"),
          backgroundColor:
            node.getAttribute("fill") === "none"
              ? "transparent"
              : node.closest(".participant-lifeline")
                ? "#e9ecef"
                : "#ffffff",
          roundness: null,
        });
        break;
      case "ellipse":
        elements.push({
          type: "ellipse",
          x: s("cx") - s("rx"),
          y: s("cy") - s("ry"),
          width: 2 * s("rx"),
          height: 2 * s("ry"),
          backgroundColor: "#ffffff",
        });
        break;
      case "text":
        elements.push(label(node, x, y));
        break;
      case "line":
        elements.push(
          line(
            [
              [n("x1"), n("y1")],
              [n("x2"), n("y2")],
            ],
            node,
          ),
        );
        break;
      case "path":
        elements.push(...paths(node));
        break;
      case "polygon": {
        const points = Array.from(node.points, (p) => [p.x, p.y]);
        if (points.at(-1).join() === points[0].join()) points.pop();
        if (
          node.closest('[data-link-type="dependency"]') &&
          points.length === 4
        ) {
          // PlantUML encodes the tip, wing, inset and opposite wing.
          elements.push(line([points[1], points[0], points[3]], node));
        } else elements.push(line(points, node, true));
        break;
      }
    }
  }
  return elements;
}
