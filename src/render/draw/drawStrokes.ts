// Draws a layer's strokes. Inside and outside strokes are drawn twice as wide and clipped
// to the inside or outside of the outline, so they line up exactly with the shape's edge.
// Lines always use centered strokes and can end in arrowheads.
import type { DxhNode, LineNode, Stroke } from '../../document/nodes/nodeTypes';
import type { DrawContext } from './drawContext';
import { clipOutline, drawOutline } from './drawOutline';
import { skColor } from './paintColor';

const HALF = 0.5;
/** Arrowhead length as a multiple of the stroke weight, with a minimum in pixels. */
const ARROW_LENGTH_PER_WEIGHT = 4;
const MIN_ARROW_LENGTH = 10;
/** Half the opening angle of an arrowhead. */
const ARROW_HALF_ANGLE_DEGREES = 30;
const DEGREES_PER_HALF_TURN = 180;
const ARROW_HALF_ANGLE = (ARROW_HALF_ANGLE_DEGREES * Math.PI) / DEGREES_PER_HALF_TURN;

export function arrowLength(weight: number): number {
  return Math.max(MIN_ARROW_LENGTH, weight * ARROW_LENGTH_PER_WEIGHT);
}

function drawArrowhead(
  context: DrawContext,
  tipX: number,
  y: number,
  direction: 1 | -1,
  weight: number,
): void {
  const { canvasKit, canvas, paint } = context;
  const length = arrowLength(weight);
  const backX = tipX - direction * length * Math.cos(ARROW_HALF_ANGLE);
  const spread = length * Math.sin(ARROW_HALF_ANGLE);
  const builder = new canvasKit.PathBuilder();
  builder.moveTo(backX, y - spread);
  builder.lineTo(tipX, y);
  builder.lineTo(backX, y + spread);
  const path = builder.detachAndDelete();
  canvas.drawPath(path, paint);
  path.delete();
}

function drawLineCaps(context: DrawContext, node: LineNode, weight: number): void {
  const y = node.height * HALF;
  if (node.endCap === 'arrow') drawArrowhead(context, node.width, y, 1, weight);
  if (node.startCap === 'arrow') drawArrowhead(context, 0, y, -1, weight);
}

/**
 * Open vector paths (and letters, which are drawn from glyph runs rather than one outline)
 * get centered strokes only.
 */
export function hasOpenPath(node: DxhNode): boolean {
  if (node.type === 'text') return true;
  return node.type === 'vector' && node.paths.some((path) => !path.closed);
}

function drawAlignedStroke(context: DrawContext, node: DxhNode, stroke: Stroke): void {
  const { canvasKit, canvas, paint } = context;
  if (stroke.align === 'center' || node.type === 'line' || hasOpenPath(node)) {
    paint.setStrokeWidth(stroke.weight);
    drawOutline(context, node, paint);
    return;
  }
  canvas.save();
  const op = stroke.align === 'inside' ? canvasKit.ClipOp.Intersect : canvasKit.ClipOp.Difference;
  clipOutline(context, node, op);
  paint.setStrokeWidth(stroke.weight * 2);
  drawOutline(context, node, paint);
  canvas.restore();
}

function drawStroke(context: DrawContext, node: DxhNode, stroke: Stroke, opacity: number): void {
  const { canvasKit, paint } = context;
  if (!stroke.visible || stroke.weight <= 0) return;
  paint.setStyle(canvasKit.PaintStyle.Stroke);
  // Freehand board ink is drawn with round ends and corners, like a real pen.
  const isInk = node.type === 'vector' && node.ink !== undefined;
  paint.setStrokeJoin(isInk ? canvasKit.StrokeJoin.Round : canvasKit.StrokeJoin.Miter);
  paint.setStrokeCap(isInk ? canvasKit.StrokeCap.Round : canvasKit.StrokeCap.Butt);
  paint.setColor(skColor(canvasKit, stroke.color, stroke.opacity * opacity));
  drawAlignedStroke(context, node, stroke);
  if (node.type === 'line') {
    paint.setStrokeJoin(canvasKit.StrokeJoin.Round);
    paint.setStrokeCap(canvasKit.StrokeCap.Round);
    paint.setStrokeWidth(stroke.weight);
    drawLineCaps(context, node, stroke.weight);
  }
  paint.setStrokeWidth(0);
}

export function drawStrokes(context: DrawContext, node: DxhNode, opacity: number): void {
  for (const stroke of node.strokes) drawStroke(context, node, stroke, opacity);
  context.paint.setStyle(context.canvasKit.PaintStyle.Fill);
}
