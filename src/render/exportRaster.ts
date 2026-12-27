// Draws one layer into PNG or JPG bytes at a scale (1x to 4x), with the same drawing code
// as the canvas, on an offscreen CanvasKit surface. JPG has no transparency, so it gets a
// white background.
import type { DxhDocument } from '../document/documentModel';
import type { NodeId } from '../document/nodes/nodeTypes';
import { drawContent } from './draw/drawContent';
import { ImageCache } from './draw/imageCache';
import { ShapePaths } from './draw/shapePath';
import { buildExportScene } from './exportScene';
import { loadRenderResources } from './loadRenderResources';

/** JPG quality, 0 to 100. */
const JPG_QUALITY = 92;
const WHITE = '#ffffff';

export type RasterFormat = 'png' | 'jpg';

export async function exportRaster(
  source: DxhDocument,
  nodeId: NodeId,
  scale: number,
  format: RasterFormat,
): Promise<Uint8Array | null> {
  const { canvasKit } = await loadRenderResources();
  const prepared = buildExportScene(source, nodeId);
  if (!prepared) return null;
  const { scene, area } = prepared;
  const width = Math.max(1, Math.ceil(area.width * scale));
  const height = Math.max(1, Math.ceil(area.height * scale));
  const surface = canvasKit.MakeSurface(width, height);
  if (!surface) return null;
  const paint = new canvasKit.Paint();
  const paths = new ShapePaths(canvasKit);
  const images = new ImageCache(canvasKit);
  try {
    const canvas = surface.getCanvas();
    canvas.clear(format === 'jpg' ? canvasKit.parseColorString(WHITE) : canvasKit.TRANSPARENT);
    canvas.scale(scale, scale);
    canvas.translate(-area.x, -area.y);
    const context = { canvasKit, canvas, paint, paths, images, assets: source.assets };
    drawContent(context, scene, area);
    const image = surface.makeImageSnapshot();
    const kind = format === 'jpg' ? canvasKit.ImageFormat.JPEG : canvasKit.ImageFormat.PNG;
    const bytes = image.encodeToBytes(kind, JPG_QUALITY);
    image.delete();
    return bytes;
  } finally {
    paint.delete();
    paths.dispose();
    images.dispose();
    surface.delete();
  }
}
