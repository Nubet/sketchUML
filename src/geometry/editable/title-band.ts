import type { GeometryElement } from "../../elements/geometry.ts";
import type { RenderConfig } from "../../config.ts";
import { shapeBounds } from "./binding.ts";
import type { Bounds, ClusterMeta, OrderedEntry, TextEntry } from "./types.ts";

export const TITLE_BAND_STROKE_CLEARANCE = 4;
const TITLE_BAND_PAD_X = 6;
const TITLE_BAND_PAD_Y = 3;
const MIN_BAND_SIZE = 12;

function pointsBounds(
  points: readonly { x: number; y: number }[],
): Bounds | undefined {
  if (points.length === 0) return undefined;
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (const point of points) {
    if (point.x < left) left = point.x;
    if (point.x > right) right = point.x;
    if (point.y < top) top = point.y;
    if (point.y > bottom) bottom = point.y;
  }
  return { left, right, top, bottom };
}

export function recordClusterMeta(
  store: Map<Element, ClusterMeta>,
  cluster: Element,
  entry: OrderedEntry,
): void {
  const current = store.get(cluster) ?? {};
  const background = entry.element.backgroundColor;
  const opacity = entry.element.opacity;
  const strokeWidth = entry.element.strokeWidth;
  if (
    !current.fill &&
    typeof background === "string" &&
    background !== "transparent"
  )
    current.fill = background;
  if (current.opacity === undefined && typeof opacity === "number")
    current.opacity = opacity;
  if (current.strokeWidth === undefined && typeof strokeWidth === "number")
    current.strokeWidth = strokeWidth;
  if (!current.bounds) {
    if (entry.shape) current.bounds = shapeBounds(entry.shape);
    else if (entry.stroke && !entry.stroke.marker)
      current.bounds = pointsBounds(entry.stroke.points);
  }
  store.set(cluster, current);
}

export function buildTitleBand(
  entry: TextEntry,
  meta: ClusterMeta | undefined,
  preset: RenderConfig,
): GeometryElement | null {
  const { element } = entry;
  const text = element.text || "";
  if (!text.trim()) return null;
  const hasClusterFill =
    meta?.fill &&
    meta.fill !== "transparent" &&
    (preset.export.background !== false ||
      meta.fill !== preset.appearance.paper);
  const fill = hasClusterFill
    ? meta.fill
    : preset.export.background !== false
      ? preset.appearance.paper
      : undefined;
  if (!fill) return null;

  const opacity =
    meta?.opacity !== undefined ? meta.opacity : preset.style?.opacity;
  const strokeWidth = meta?.strokeWidth ?? preset.appearance.stroke;
  let x = element.x - TITLE_BAND_PAD_X;
  let y = element.y - TITLE_BAND_PAD_Y;
  let width = Math.max(MIN_BAND_SIZE, entry.width) + TITLE_BAND_PAD_X * 2;
  let height = Math.max(MIN_BAND_SIZE, entry.height) + TITLE_BAND_PAD_Y * 2;

  const bounds = meta?.bounds;
  if (bounds) {
    const innerLeft = bounds.left + strokeWidth;
    const innerRight = bounds.right - strokeWidth;
    const maxWidth = innerRight - innerLeft;
    if (maxWidth > 0) {
      width = Math.min(width, maxWidth);
      x = Math.max(innerLeft, Math.min(x, innerRight - width));
    }
    const minTop = bounds.top + strokeWidth + TITLE_BAND_STROKE_CLEARANCE;
    if (y < minTop && minTop < bounds.bottom - strokeWidth) {
      const bottom = Math.max(minTop + 1, y + height);
      y = minTop;
      height = Math.max(1, bottom - y);
    }
  }

  return {
    type: "rectangle",
    x,
    y,
    width,
    height,
    angle: element.angle || 0,
    strokeColor: "transparent",
    backgroundColor: fill,
    fillStyle: "solid",
    roughness: 0,
    strokeWidth: 0,
    ...(opacity !== undefined ? { opacity } : {}),
  };
}
