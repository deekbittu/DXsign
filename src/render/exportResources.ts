// CanvasKit objects shared by one export: a paint, outline and image caches, and a way
// to draw a single layer into PNG bytes (used by PDF export for looks that PDF has no
// vector form for, such as gradients, images, shadows and blurs).
import type { CanvasKit } from 'canvaskit-wasm';
import type { DxhAsset } from '../document/documentModel';
import type { Rect } from '../document/geometry/rect';
import { drawItem } from './draw/drawItem';
import { ImageCache } from './draw/imageCache';
import { ShapePaths } from './draw/shapePath';
import type { SceneItem } from './scene/sceneIndex';

export class ExportResources {
  readonly paths: ShapePaths;
  private readonly images: ImageCache;
  private readonly paint;

  constructor(
    readonly canvasKit: CanvasKit,
    private readonly assets: Readonly<Record<string, DxhAsset>>,
  ) {
    this.paths = new ShapePaths(canvasKit);
    this.images = new ImageCache(canvasKit);
    this.paint = new canvasKit.Paint();
  }

  /** PNG bytes of one layer alone (without its children) over `area`, at `scale`. */
  rasterItem(item: SceneItem, opacity: number, area: Rect, scale: number): Uint8Array | null {
    const { canvasKit } = this;
    const width = Math.max(1, Math.ceil(area.width * scale));
    const height = Math.max(1, Math.ceil(area.height * scale));
    const surface = canvasKit.MakeSurface(width, height);
    if (!surface) return null;
    try {
      const canvas = surface.getCanvas();
      canvas.clear(canvasKit.TRANSPARENT);
      canvas.scale(scale, scale);
      canvas.translate(-area.x, -area.y);
      const context = {
        canvasKit,
        canvas,
        paint: this.paint,
        paths: this.paths,
        images: this.images,
        assets: this.assets,
      };
      drawItem(context, item, opacity);
      const image = surface.makeImageSnapshot();
      const bytes = image.encodeToBytes(canvasKit.ImageFormat.PNG, 0);
      image.delete();
      return bytes;
    } finally {
      surface.delete();
    }
  }

  dispose(): void {
    this.paint.delete();
    this.paths.dispose();
    this.images.dispose();
  }
}
