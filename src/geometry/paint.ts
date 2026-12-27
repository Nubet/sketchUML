import { texture, pigment } from "../visual.ts";
import type { RenderConfig } from "../config.ts";
import { classify, roleDefaults, paletteKey, type Role } from "../semantic.ts";
import { isControlFill } from "./shapes.ts";

export function semanticPaint(doc: Document, config: RenderConfig) {
  const { style, appearance, sourceLines } = config;
  const type = doc.documentElement.getAttribute("data-diagram-type") ?? "";
  const palette = {
    ...roleDefaults(style?.theme),
    ...(style?.paperInk ? { boundary: roleDefaults("light").boundary } : {}),
    ...style?.[paletteKey(style?.theme)],
  };
  const groups = new Map<Element, Role>();
  if (style?.semantic) {
    for (const group of doc.querySelectorAll(".entity,.participant,.cluster")) {
      const declaration =
        sourceLines?.[Number(group.getAttribute("data-source-line"))];
      const name = group.querySelector("text")?.textContent ?? "";
      groups.set(
        group,
        group.matches(".cluster")
          ? frameRole(
              declaration,
              group.getAttribute("data-qualified-name") ?? "",
            )
          : classify(type, name, declaration),
      );
    }
  }
  return (node: SVGElement, fill: string, marker = false) => {
    if (!style?.semantic || (isControlFill(node) && !marker)) return {};
    const link = node.closest(".link,.message");
    if (link) {
      const target = doc.getElementById(
        link.getAttribute("data-entity-2") ?? "",
      );
      const failed =
        (target && groups.get(target) === "error") ||
        /\b(error|failed|rejected|denied)\b/i.test(link.textContent ?? "");
      const dashed = link.querySelector(
        '[style*="stroke-dasharray"],[stroke-dasharray]',
      );
      const strokeColor = failed
        ? style.paperInk
          ? roleDefaults("light").error[1]
          : palette.error[1]
        : dashed
          ? style.theme === "dark" && !style.paperInk
            ? "#a4aab0"
            : "#495057"
          : appearance.ink;
      return {
        strokeColor,
        ...(fill === appearance.ink ? { backgroundColor: strokeColor } : {}),
        ...(dashed && !marker
          ? { strokeWidth: Math.max(1, appearance.stroke * 0.75) }
          : {}),
        roughness: marker
          ? appearance.markerRoughness
          : Math.min(0.75, appearance.roughness),
      };
    }
    const group = node.closest(".entity,.participant,.cluster");
    const fragment =
      type === "SEQUENCE" && node.matches('svg > g > rect[fill="none"]');
    // Activity SVG has no entity groups. Paint only filled action/decision
    // surfaces, preserving arrowheads and start/end control symbols.
    let activityRole: Role | undefined;
    if (
      type === "ACTIVITY" &&
      !group &&
      fill === appearance.paper &&
      node.matches("rect,polygon,path")
    ) {
      const captions: string[] = [];
      for (
        let next = node.nextElementSibling;
        next?.matches("text");
        next = next.nextElementSibling
      )
        captions.push(next.textContent ?? "");
      activityRole = node.matches("polygon")
        ? "external"
        : classify(type, captions.join(" "));
    }
    const role = fragment
      ? "boundary"
      : (group && groups.get(group)) || activityRole;
    if (!role) return {};
    const [backgroundColor, strokeColor] = palette[role];
    if (fragment || group?.matches(".cluster")) {
      const frame = node.matches("rect,path,polygon");
      return {
        strokeColor,
        strokeWidth: appearance.detail,
        opacity: Math.round(
          style.opacity * (fragment ? 0.42 : role === "boundary" ? 0.68 : 0.36),
        ),
        ...(frame ? { backgroundColor, fillStyle: "solid" } : {}),
      };
    }
    // Preserve class badges, their glyphs and compartment dividers.
    if (type === "CLASS" && !node.matches("rect"))
      return node.matches("line") && appearance.surfaceInk
        ? { strokeColor: appearance.surfaceInk }
        : {};
    const { fillStyle, edges } = texture(style, role);
    return {
      ...((style.visual || style.roleEdges?.[role]) &&
      node.matches("rect") &&
      Number(node.getAttribute("rx")) < 10 &&
      fill === appearance.paper
        ? { roundness: edges === "round" ? { type: 3 } : null }
        : {}),
      strokeColor,
      ...(fill === appearance.paper
        ? {
            backgroundColor: pigment(style, backgroundColor, strokeColor, role),
            fillStyle,
          }
        : {}),
    };
  };
}

function frameRole(declaration = "", qualifiedName: string): Role {
  if (!/^\s*(node|device)\b/i.test(declaration)) return "boundary";
  if (
    /\b(region|environment|production|staging|development)\b/i.test(declaration)
  )
    return "boundary";
  return qualifiedName.includes(".") && !/\bcluster\b/i.test(declaration)
    ? "service"
    : "client";
}
