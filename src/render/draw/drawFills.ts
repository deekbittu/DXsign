// Draws a layer's fills, bottom to top: solid colors, linear and radial gradients, and
// images. Gradient points are in the layer's 0-to-1 box, so they stretch with the layer.
import type { Shader } from 'canvaskit-wasm';
import type { DxhNode, GradientPaint, ImagePaint, Paint } from '../../document/nodes/nodeTypes';
import type { DrawContext } from './drawContext';
import { drawOutline } from './drawOutline';
import { placeImage } from './imageFit';
import { skColor } from './paintColor';

/** Scales the 0-to-1 box to the layer's size. */
function boxMatrix(node: DxhNode): number[] {
  return [node.width, 0, 0, 0, node.height, 0, 0, 0, 1];
}

function gradientShader(context: DrawContext, node: DxhNode, fill: GradientPaint): Shader {
  const { canvasKit } = context;
  const colors = fill.stops.map((stop) => skColor(canvasKit, stop.color, stop.opacity));
  const positions = fill.stops.map((stop) => stop.position);
  const from = [fill.from.x, fill.from.y];
  if (fill.type === 'linear') {
    const to = [fill.to.x, fill.to.y];
    return canvasKit.Shader.MakeLinearGradient(
      from,
      to,
      colors,
      positions,
      canvasKit.TileMode.Clamp,
      boxMatrix(node),
    );
  }
  const radius = Math.hypot(fill.to.x - fill.from.x, fill.to.y - fill.from.y);
  return canvasKit.Shader.MakeRadialGradient(
    from,
    radius,
    colors,
    positions,
    canvasKit.TileMode.Clamp,
    boxMatrix(node),
  );
}

function imageShader(context: DrawContext, node: DxhNode, fill: ImagePaint): Shader | null {
  const { canvasKit } = context;
  const image = context.images.get(context.assets[fill.assetId]);
  if (!image) return null;
  const size = { width: image.width(), height: image.height() };
  const place = placeImage(fill.scaleMode, size, node);
  const tile = fill.scaleMode === 'tile' ? canvasKit.TileMode.Repeat : canvasKit.TileMode.Decal;
  const matrix = [place.scaleX, 0, place.x, 0, place.scaleY, place.y, 0, 0, 1];
  return image.makeShaderOptions(
    tile,
    tile,
    canvasKit.FilterMode.Linear,
    canvasKit.MipmapMode.None,
    matrix,
  );
}

function shaderFor(context: DrawContext, node: DxhNode, fill: Paint): Shader | null {
  if (fill.type === 'image') return imageShader(context, node, fill);
  if (fill.type === 'solid') return null;
  return gradientShader(context, node, fill);
}

function drawFill(context: DrawContext, node: DxhNode, fill: Paint, opacity: number): void {
  const { canvasKit, paint } = context;
  if (!fill.visible) return;
  paint.setStyle(canvasKit.PaintStyle.Fill);
  if (fill.type === 'solid') {
    paint.setColor(skColor(canvasKit, fill.color, fill.opacity * opacity));
    drawOutline(context, node, paint);
    return;
  }
  const shader = shaderFor(context, node, fill);
  if (!shader) return;
  paint.setColor(skColor(canvasKit, '#000000', fill.opacity * opacity));
  paint.setShader(shader);
  drawOutline(context, node, paint);
  paint.setShader(null);
  shader.delete();
}

/** `opacity` is the layer's own opacity times the opacity of the frames around it. */
export function drawFills(context: DrawContext, node: DxhNode, opacity: number): void {
  if (node.type === 'line') return;
  for (const fill of node.fills) drawFill(context, node, fill, opacity);
}
