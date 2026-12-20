// The view onto the page: where the page origin sits on screen and how far it is zoomed.
// screen = page × zoom + offset. All functions return a new camera.
import type { Point } from '../../document/geometry/matrix';
import type { Rect } from '../../document/geometry/rect';

export interface Camera {
  /** Screen position (CSS pixels) of page point (0, 0). */
  readonly offsetX: number;
  readonly offsetY: number;
  /** 1 = 100%. */
  readonly zoom: number;
}

export interface ViewportSize {
  readonly width: number;
  readonly height: number;
}

export const MIN_ZOOM = 0.02;
export const MAX_ZOOM = 256;
/** Each zoom-in step multiplies the zoom by this. */
export const ZOOM_STEP = 2;
/** Space left around content when zooming to fit, in CSS pixels. */
export const FIT_PADDING = 64;
const HALF = 0.5;

export const DEFAULT_CAMERA: Camera = { offsetX: 0, offsetY: 0, zoom: 1 };

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function screenToPage(camera: Camera, point: Point): Point {
  return {
    x: (point.x - camera.offsetX) / camera.zoom,
    y: (point.y - camera.offsetY) / camera.zoom,
  };
}

export function pageToScreen(camera: Camera, point: Point): Point {
  return { x: point.x * camera.zoom + camera.offsetX, y: point.y * camera.zoom + camera.offsetY };
}

export function panBy(camera: Camera, deltaX: number, deltaY: number): Camera {
  return { ...camera, offsetX: camera.offsetX + deltaX, offsetY: camera.offsetY + deltaY };
}

/** Zooms while keeping the page point under `anchor` (a screen point) still. */
export function zoomAt(camera: Camera, nextZoom: number, anchor: Point): Camera {
  const zoom = clampZoom(nextZoom);
  const pagePoint = screenToPage(camera, anchor);
  return { zoom, offsetX: anchor.x - pagePoint.x * zoom, offsetY: anchor.y - pagePoint.y * zoom };
}

export function viewportCenter(viewport: ViewportSize): Point {
  return { x: viewport.width * HALF, y: viewport.height * HALF };
}

/** The part of the page that is visible, in page coordinates. */
export function visiblePageRect(camera: Camera, viewport: ViewportSize): Rect {
  const topLeft = screenToPage(camera, { x: 0, y: 0 });
  return {
    x: topLeft.x,
    y: topLeft.y,
    width: viewport.width / camera.zoom,
    height: viewport.height / camera.zoom,
  };
}

/** Centers `rect` in the viewport, zoomed so it fits with padding (never above `maxZoom`). */
export function fitRect(rect: Rect, viewport: ViewportSize, maxZoom = 1): Camera {
  const availableWidth = Math.max(1, viewport.width - FIT_PADDING * 2);
  const availableHeight = Math.max(1, viewport.height - FIT_PADDING * 2);
  const zoom = clampZoom(
    Math.min(
      maxZoom,
      availableWidth / Math.max(rect.width, 1),
      availableHeight / Math.max(rect.height, 1),
    ),
  );
  const center = viewportCenter(viewport);
  return {
    zoom,
    offsetX: center.x - (rect.x + rect.width * HALF) * zoom,
    offsetY: center.y - (rect.y + rect.height * HALF) * zoom,
  };
}

export function zoomPercent(camera: Camera): number {
  const PERCENT = 100;
  return Math.round(camera.zoom * PERCENT);
}
