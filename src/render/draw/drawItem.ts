// Draws one layer (groups and masks draw nothing themselves; a mask only clips the layers
// above it): drop shadows, fills, inner shadows, then strokes. When the layer is
// see-through, uses a blend mode or is blurred, it is drawn into its own layer first so
// overlapping fills and strokes don't show through each other. The canvas is already set
// up for page coordinates; the layer's own matrix is applied here.
import type { BlendMode as SkBlendMode, CanvasKit, Paint } from 'canvaskit-wasm';
import type { BlendMode, BlurEffect, DxhNode } from '../../document/nodes/nodeTypes';
import type { SceneItem } from '../scene/sceneIndex';
import type { DrawContext } from './drawContext';
import { drawFills } from './drawFills';
import { clipOutline } from './drawOutline';
import { drawShadows } from './drawShadows';
import { drawStrokes } from './drawStrokes';
import { toSkMatrix } from './paintColor';

export { setPaintColor, toSkMatrix } from './paintColor';

const BLUR_TO_SIGMA = 0.5;

function skBlendMode(canvasKit: CanvasKit, mode: BlendMode): SkBlendMode {
  const modes = canvasKit.BlendMode;
  const table: Record<BlendMode, SkBlendMode> = {
    normal: modes.SrcOver,
    darken: modes.Darken,
    multiply: modes.Multiply,
    'color-burn': modes.ColorBurn,
    lighten: modes.Lighten,
    screen: modes.Screen,
    'color-dodge': modes.ColorDodge,
    overlay: modes.Overlay,
    'soft-light': modes.SoftLight,
    'hard-light': modes.HardLight,
    difference: modes.Difference,
    exclusion: modes.Exclusion,
    hue: modes.Hue,
    saturation: modes.Saturation,
    color: modes.Color,
    luminosity: modes.Luminosity,
  };
  return table[mode];
}

function blurOf(node: DxhNode, type: BlurEffect['type']): number {
  let radius = 0;
  for (const effect of node.effects) {
    if (effect.type === type && effect.visible) radius = Math.max(radius, effect.radius);
  }
  return radius;
}

/** Blurs what is already drawn behind the layer, inside its outline. */
function blurBackground(context: DrawContext, node: DxhNode): void {
  const radius = blurOf(node, 'background-blur');
  if (radius <= 0 || node.type === 'line') return;
  const { canvasKit, canvas } = context;
  const sigma = radius * BLUR_TO_SIGMA;
  const filter = canvasKit.ImageFilter.MakeBlur(sigma, sigma, canvasKit.TileMode.Clamp, null);
  canvas.save();
  clipOutline(context, node, canvasKit.ClipOp.Intersect);
  canvas.saveLayer(undefined, null, filter);
  canvas.restore();
  canvas.restore();
  filter.delete();
}

function needsOwnLayer(node: DxhNode, opacity: number): boolean {
  return opacity < 1 || node.blendMode !== 'normal' || blurOf(node, 'layer-blur') > 0;
}

/** Opens a layer with the node's opacity, blend mode and blur. Returns its paint. */
function openLayer(context: DrawContext, node: DxhNode, opacity: number): Paint {
  const { canvasKit, canvas } = context;
  const layerPaint = new canvasKit.Paint();
  layerPaint.setAlphaf(opacity);
  layerPaint.setBlendMode(skBlendMode(canvasKit, node.blendMode));
  const sigma = blurOf(node, 'layer-blur') * BLUR_TO_SIGMA;
  if (sigma > 0) {
    const filter = canvasKit.ImageFilter.MakeBlur(sigma, sigma, canvasKit.TileMode.Decal, null);
    layerPaint.setImageFilter(filter);
    filter.delete();
  }
  canvas.saveLayer(layerPaint);
  return layerPaint;
}

function drawLayerContent(context: DrawContext, node: DxhNode, opacity: number): void {
  drawShadows(context, node, 'drop-shadow', opacity);
  drawFills(context, node, opacity);
  drawShadows(context, node, 'inner-shadow', opacity);
  drawStrokes(context, node, opacity);
}

/** `inheritedOpacity` is the product of the opacities of the frames around the layer. */
export function drawItem(context: DrawContext, item: SceneItem, inheritedOpacity: number): void {
  const { canvas } = context;
  const { node } = item;
  if (node.type === 'group' || node.isMask === true) return;
  canvas.save();
  canvas.concat(toSkMatrix(item.matrix));
  blurBackground(context, node);
  const opacity = inheritedOpacity * node.opacity;
  if (needsOwnLayer(node, opacity)) {
    const layerPaint = openLayer(context, node, opacity);
    drawLayerContent(context, node, 1);
    canvas.restore();
    layerPaint.delete();
  } else {
    drawLayerContent(context, node, 1);
  }
  canvas.restore();
}
