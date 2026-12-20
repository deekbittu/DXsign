// Draws one layer (frame or rectangle) with its fills, corner radius and opacity. The
// canvas is already set up for page coordinates; the layer's own matrix is applied here.
import type { Canvas, CanvasKit, Paint } from 'canvaskit-wasm';
import type { Matrix } from '../../document/geometry/matrix';
import type { Paint as FillPaint } from '../../document/nodes/nodeTypes';
import { LruCache } from '../lruCache';
import type { SceneItem } from '../scene/sceneIndex';

/** Index of the alpha value in a CanvasKit color (red, green, blue, alpha). */
const ALPHA_CHANNEL = 3;
/** Distinct colors kept parsed; a design rarely uses more. */
const COLOR_CACHE_SIZE = 512;
const parsedColors = new LruCache<string, Float32Array>(COLOR_CACHE_SIZE);

/** Converts our [a, b, c, d, e, f] matrix to CanvasKit's 3 × 3 row-major form. */
export function toSkMatrix(matrix: Matrix): number[] {
  const [a, b, c, d, e, f] = matrix;
  return [a, c, e, b, d, f, 0, 0, 1];
}

export function setPaintColor(
  canvasKit: CanvasKit,
  paint: Paint,
  hex: string,
  alpha: number,
): void {
  let parsed = parsedColors.get(hex);
  if (!parsed) {
    parsed = canvasKit.parseColorString(hex);
    parsedColors.set(hex, parsed);
  }
  const color = Float32Array.from(parsed);
  color[ALPHA_CHANNEL] = alpha;
  paint.setColor(color);
}

function drawFill(
  canvasKit: CanvasKit,
  canvas: Canvas,
  paint: Paint,
  item: SceneItem,
  fill: FillPaint,
  opacity: number,
): void {
  if (!fill.visible) return;
  paint.setStyle(canvasKit.PaintStyle.Fill);
  setPaintColor(canvasKit, paint, fill.color, fill.opacity * opacity);
  const rect = canvasKit.XYWHRect(0, 0, item.node.width, item.node.height);
  const radius = Math.min(item.node.cornerRadius, item.node.width / 2, item.node.height / 2);
  if (radius > 0) canvas.drawRRect(canvasKit.RRectXY(rect, radius, radius), paint);
  else canvas.drawRect(rect, paint);
}

/** `inheritedOpacity` is the product of the opacities of the frames around the layer. */
export function drawItem(
  canvasKit: CanvasKit,
  canvas: Canvas,
  paint: Paint,
  item: SceneItem,
  inheritedOpacity: number,
): void {
  canvas.save();
  canvas.concat(toSkMatrix(item.matrix));
  const opacity = inheritedOpacity * item.node.opacity;
  for (const fill of item.node.fills) drawFill(canvasKit, canvas, paint, item, fill, opacity);
  canvas.restore();
}
