// Shared drawing helpers: converting colors and matrices to CanvasKit's forms.
import type { CanvasKit, Paint } from 'canvaskit-wasm';
import type { Matrix } from '../../document/geometry/matrix';
import { LruCache } from '../lruCache';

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

/** A CanvasKit color for "#rrggbb" with the given alpha (0 to 1). */
export function skColor(canvasKit: CanvasKit, hex: string, alpha: number): Float32Array {
  let parsed = parsedColors.get(hex);
  if (!parsed) {
    parsed = canvasKit.parseColorString(hex);
    parsedColors.set(hex, parsed);
  }
  const color = Float32Array.from(parsed);
  color[ALPHA_CHANNEL] = alpha;
  return color;
}

export function setPaintColor(
  canvasKit: CanvasKit,
  paint: Paint,
  hex: string,
  alpha: number,
): void {
  paint.setColor(skColor(canvasKit, hex, alpha));
}
