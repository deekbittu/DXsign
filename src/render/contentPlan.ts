// Decides how much of the design image to redraw for the next frame. A change of zoom,
// size or background redraws everything. A pan moves the existing image by whole device
// pixels and draws only the strips that came into view, plus any layers that changed.
// Kept apart from the renderer so it can be tested without a GPU.
import { unionRects, type Rect } from '../document/geometry/rect';
import { screenToPage, type Camera } from '../editor/camera/camera';

export interface ContentView {
  readonly camera: Camera;
  readonly backgroundColor: string;
  readonly cssWidth: number;
  readonly cssHeight: number;
  readonly pixelRatio: number;
}

export interface SceneChanges {
  readonly full: boolean;
  readonly areas: readonly Rect[];
}

export type ContentPlan =
  | { readonly kind: 'full' }
  | {
      readonly kind: 'partial';
      /** How far to move the existing image, in CSS pixels; null when the view is still. */
      readonly shift: { readonly x: number; readonly y: number } | null;
      /** Page areas to redraw after the move. */
      readonly areas: readonly Rect[];
    };

/** Shifts closer than this to a whole device pixel count as whole. */
const WHOLE_PIXEL_TOLERANCE = 1e-6;

function isWholeDevicePixels(cssPixels: number, pixelRatio: number): boolean {
  const device = cssPixels * pixelRatio;
  return Math.abs(device - Math.round(device)) < WHOLE_PIXEL_TOLERANCE;
}

function sameFrame(previous: ContentView, next: ContentView): boolean {
  return (
    previous.camera.zoom === next.camera.zoom &&
    previous.backgroundColor === next.backgroundColor &&
    previous.cssWidth === next.cssWidth &&
    previous.cssHeight === next.cssHeight &&
    previous.pixelRatio === next.pixelRatio
  );
}

/** Screen strips uncovered by moving the image by (x, y), as page rectangles. */
function exposedStrips(view: ContentView, x: number, y: number): Rect[] {
  const { cssWidth: width, cssHeight: height, camera } = view;
  const screenStrips: Rect[] = [];
  if (x > 0) screenStrips.push({ x: 0, y: 0, width: x, height });
  if (x < 0) screenStrips.push({ x: width + x, y: 0, width: -x, height });
  if (y > 0) screenStrips.push({ x: 0, y: 0, width, height: y });
  if (y < 0) screenStrips.push({ x: 0, y: height + y, width, height: -y });
  return screenStrips.map((strip) => {
    const topLeft = screenToPage(camera, { x: strip.x, y: strip.y });
    return {
      x: topLeft.x,
      y: topLeft.y,
      width: strip.width / camera.zoom,
      height: strip.height / camera.zoom,
    };
  });
}

export function planContentUpdate(
  previous: ContentView | null,
  next: ContentView,
  changes: SceneChanges,
): ContentPlan {
  if (!previous || changes.full || !sameFrame(previous, next)) return { kind: 'full' };
  const x = next.camera.offsetX - previous.camera.offsetX;
  const y = next.camera.offsetY - previous.camera.offsetY;
  const isWhole =
    isWholeDevicePixels(x, next.pixelRatio) && isWholeDevicePixels(y, next.pixelRatio);
  if (!isWhole || Math.abs(x) >= next.cssWidth || Math.abs(y) >= next.cssHeight) {
    return { kind: 'full' };
  }
  const changed = unionRects(changes.areas);
  const areas = [...exposedStrips(next, x, y), ...(changed ? [changed] : [])];
  return { kind: 'partial', shift: x === 0 && y === 0 ? null : { x, y }, areas };
}
