// Drop shadows (drawn behind the layer) and inner shadows (drawn on top of its fills,
// inside its outline). Blur values follow the usual design-tool convention: the blur is
// twice the Gaussian sigma. Spread grows or shrinks the shadow's outline.
import type { Path } from 'canvaskit-wasm';
import type { DxhNode, ShadowEffect } from '../../document/nodes/nodeTypes';
import type { DrawContext } from './drawContext';
import { clipOutline } from './drawOutline';
import { skColor } from './paintColor';

const BLUR_TO_SIGMA = 0.5;
/** How far a Gaussian blur reaches, in sigmas. */
const BLUR_REACH_SIGMAS = 3;

/** Extra room a shadow needs around the layer's box. */
export function shadowReach(effect: ShadowEffect): number {
  const blur = effect.blur * BLUR_TO_SIGMA * BLUR_REACH_SIGMAS;
  return blur + Math.max(Math.abs(effect.x), Math.abs(effect.y)) + Math.abs(effect.spread);
}

function widestStroke(node: DxhNode): number {
  return node.strokes.reduce((widest, stroke) => Math.max(widest, stroke.weight), 0);
}

/** The outline a shadow uses: the shape grown or shrunk by `spread`. Caller deletes it. */
function spreadOutline(context: DrawContext, node: DxhNode, spread: number): Path | null {
  const { canvasKit } = context;
  const shape = context.paths.get(node);
  const base =
    node.type === 'line' ? shape.makeStroked({ width: widestStroke(node) }) : shape.copy();
  if (!base || spread === 0) return base;
  const ring = base.makeStroked({ width: Math.abs(spread) * 2 });
  const op = spread > 0 ? canvasKit.PathOp.Union : canvasKit.PathOp.Difference;
  const result = ring ? canvasKit.Path.MakeFromOp(base, ring, op) : null;
  ring?.delete();
  base.delete();
  return result;
}

/** Draws `path` blurred, in the shadow's color, moved by the shadow's offset. */
function drawBlurred(
  context: DrawContext,
  path: Path,
  effect: ShadowEffect,
  opacity: number,
): void {
  const { canvasKit, canvas, paint } = context;
  const sigma = effect.blur * BLUR_TO_SIGMA;
  const blur =
    sigma > 0 ? canvasKit.MaskFilter.MakeBlur(canvasKit.BlurStyle.Normal, sigma, true) : null;
  paint.setStyle(canvasKit.PaintStyle.Fill);
  paint.setColor(skColor(canvasKit, effect.color, effect.opacity * opacity));
  paint.setMaskFilter(blur);
  canvas.save();
  canvas.translate(effect.x, effect.y);
  canvas.drawPath(path, paint);
  canvas.restore();
  paint.setMaskFilter(null);
  blur?.delete();
}

function drawDropShadow(
  context: DrawContext,
  node: DxhNode,
  effect: ShadowEffect,
  opacity: number,
): void {
  const outline = spreadOutline(context, node, effect.spread);
  if (!outline) return;
  drawBlurred(context, outline, effect, opacity);
  outline.delete();
}

function drawInnerShadow(
  context: DrawContext,
  node: DxhNode,
  effect: ShadowEffect,
  opacity: number,
): void {
  const { canvasKit, canvas } = context;
  if (node.type === 'line') return;
  const hole = spreadOutline(context, node, -effect.spread);
  if (!hole) return;
  const reach = shadowReach(effect) + 1;
  const outer = canvasKit.Path.MakeFromCmds([
    canvasKit.MOVE_VERB,
    -reach,
    -reach,
    canvasKit.LINE_VERB,
    node.width + reach,
    -reach,
    canvasKit.LINE_VERB,
    node.width + reach,
    node.height + reach,
    canvasKit.LINE_VERB,
    -reach,
    node.height + reach,
    canvasKit.CLOSE_VERB,
  ]);
  const ring = outer ? canvasKit.Path.MakeFromOp(outer, hole, canvasKit.PathOp.Difference) : null;
  if (ring) {
    canvas.save();
    clipOutline(context, node, canvasKit.ClipOp.Intersect);
    drawBlurred(context, ring, effect, opacity);
    canvas.restore();
  }
  ring?.delete();
  outer?.delete();
  hole.delete();
}

export function drawShadows(
  context: DrawContext,
  node: DxhNode,
  kind: ShadowEffect['type'],
  opacity: number,
): void {
  for (const effect of node.effects) {
    if (effect.type !== kind || !effect.visible) continue;
    if (kind === 'drop-shadow') drawDropShadow(context, node, effect, opacity);
    else drawInnerShadow(context, node, effect, opacity);
  }
}
