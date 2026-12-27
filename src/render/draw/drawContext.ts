// Everything the layer drawing code needs: CanvasKit, the canvas, a reusable paint, and the
// caches for outlines and images. One context is made per frame by the renderer.
import type { Canvas, CanvasKit, Paint } from 'canvaskit-wasm';
import type { DxhAsset } from '../../document/documentModel';
import type { ImageCache } from './imageCache';
import type { ShapePaths } from './shapePath';

export interface DrawContext {
  readonly canvasKit: CanvasKit;
  readonly canvas: Canvas;
  /** Reused for every draw call; each caller sets what it needs and resets it afterwards. */
  readonly paint: Paint;
  readonly paths: ShapePaths;
  readonly images: ImageCache;
  readonly assets: Readonly<Record<string, DxhAsset>>;
}
