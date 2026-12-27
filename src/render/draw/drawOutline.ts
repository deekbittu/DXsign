// Draws or clips to a layer's outline. Rectangles and ellipses use CanvasKit's direct calls,
// which are faster than paths when a page has thousands of layers; other shapes use the
// cached path. Text draws its letters, and clips to its box.
import type { ClipOp, Paint } from 'canvaskit-wasm';
import type { DxhNode, TextNode } from '../../document/nodes/nodeTypes';
import { layoutText } from '../text/textLayout';
import type { DrawContext } from './drawContext';

const HALF = 0.5;

type SimpleShape =
  | { readonly kind: 'rect'; readonly radius: number }
  | { readonly kind: 'oval' }
  | { readonly kind: 'path' };

function simpleShape(node: DxhNode): SimpleShape {
  if (node.type === 'ellipse') return { kind: 'oval' };
  if (node.type === 'text') return { kind: 'rect', radius: 0 };
  if (node.type === 'rectangle' || node.type === 'frame') {
    const radius = Math.max(0, Math.min(node.cornerRadius, node.width * HALF, node.height * HALF));
    return { kind: 'rect', radius };
  }
  return { kind: 'path' };
}

/** Draws a text layer's letters with `paint`. Nothing is drawn until fonts are loaded. */
function drawText(context: DrawContext, node: TextNode, paint: Paint): void {
  const layout = layoutText(node);
  if (!layout) return;
  for (const blob of layout.blobs) context.canvas.drawTextBlob(blob, 0, layout.offsetY, paint);
}

export function drawOutline(context: DrawContext, node: DxhNode, paint: Paint): void {
  const { canvasKit, canvas } = context;
  if (node.type === 'text') {
    drawText(context, node, paint);
    return;
  }
  const shape = simpleShape(node);
  const rect = canvasKit.XYWHRect(0, 0, node.width, node.height);
  if (shape.kind === 'oval') canvas.drawOval(rect, paint);
  else if (shape.kind === 'path') canvas.drawPath(context.paths.get(node), paint);
  else if (shape.radius > 0) {
    canvas.drawRRect(canvasKit.RRectXY(rect, shape.radius, shape.radius), paint);
  } else canvas.drawRect(rect, paint);
}

/** Clips the canvas to the outline (Intersect) or to everything outside it (Difference). */
export function clipOutline(context: DrawContext, node: DxhNode, op: ClipOp): void {
  const { canvasKit, canvas } = context;
  const shape = simpleShape(node);
  const rect = canvasKit.XYWHRect(0, 0, node.width, node.height);
  if (shape.kind === 'rect' && shape.radius === 0) canvas.clipRect(rect, op, true);
  else if (shape.kind === 'rect') {
    canvas.clipRRect(canvasKit.RRectXY(rect, shape.radius, shape.radius), op, true);
  } else canvas.clipPath(context.paths.get(node), op, true);
}
