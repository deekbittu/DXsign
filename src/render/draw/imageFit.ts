// Where an image fill sits inside a layer's box for each scale mode. Kept apart from the
// drawing code so it can be tested without CanvasKit.
import type { ImageScaleMode } from '../../document/nodes/nodeTypes';

const HALF = 0.5;

export interface ImagePlacement {
  readonly scaleX: number;
  readonly scaleY: number;
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

/**
 * fill: covers the box and crops the overflow, centered. fit: shows the whole image,
 * centered. stretch: fills the box exactly. tile: repeats at the image's own size.
 */
export function placeImage(mode: ImageScaleMode, image: Size, box: Size): ImagePlacement {
  if (image.width <= 0 || image.height <= 0) return { scaleX: 1, scaleY: 1, x: 0, y: 0 };
  if (mode === 'tile') return { scaleX: 1, scaleY: 1, x: 0, y: 0 };
  if (mode === 'stretch') {
    return { scaleX: box.width / image.width, scaleY: box.height / image.height, x: 0, y: 0 };
  }
  const ratios = [box.width / image.width, box.height / image.height];
  const scale = mode === 'fill' ? Math.max(...ratios) : Math.min(...ratios);
  return {
    scaleX: scale,
    scaleY: scale,
    x: (box.width - image.width * scale) * HALF,
    y: (box.height - image.height * scale) * HALF,
  };
}
