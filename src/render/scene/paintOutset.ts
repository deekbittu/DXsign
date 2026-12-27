// How far a layer's drawing reaches beyond its box: strokes outside the edge, arrowheads,
// shadows and blurs. The scene index uses it so redraws and culling include all of it.
import type { DxhNode, Stroke } from '../../document/nodes/nodeTypes';
import { shadowReach } from '../draw/drawShadows';
import { arrowLength, hasOpenPath } from '../draw/drawStrokes';

const HALF = 0.5;
const BLUR_REACH = 1.5;
/** Miter joins on sharp corners reach further than half the stroke weight. */
const MITER_ALLOWANCE = 4;

function strokeOutset(node: DxhNode, stroke: Stroke): number {
  if (!stroke.visible) return 0;
  if (node.type === 'line') {
    const arrows = node.startCap === 'arrow' || node.endCap === 'arrow';
    return arrows ? arrowLength(stroke.weight) : stroke.weight * HALF;
  }
  const sharpCorners = node.type === 'polygon' || node.type === 'star' || node.type === 'vector';
  const align = hasOpenPath(node) ? 'center' : stroke.align;
  const reach = align === 'inside' ? 0 : align === 'center' ? HALF : 1;
  return stroke.weight * reach * (sharpCorners ? MITER_ALLOWANCE : 1);
}

/** Shadows copy the stroked outline, so their reach adds to the stroke's. */
/** Share of the font size that letters may reach outside a text box. */
const TEXT_OVERHANG = 0.5;

export function paintOutset(node: DxhNode): number {
  if (node.type === 'group') return 0;
  let strokes = 0;
  for (const stroke of node.strokes) strokes = Math.max(strokes, strokeOutset(node, stroke));
  // Letters can reach past the box (italics, accents, tight line heights).
  let outset = node.type === 'text' ? strokes + node.fontSize * TEXT_OVERHANG : strokes;
  for (const effect of node.effects) {
    if (!effect.visible) continue;
    if (effect.type === 'drop-shadow') outset = Math.max(outset, strokes + shadowReach(effect));
    if (effect.type === 'layer-blur')
      outset = Math.max(outset, strokes + effect.radius * BLUR_REACH);
  }
  return outset;
}
