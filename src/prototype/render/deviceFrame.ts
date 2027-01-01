// A plain, original device outline drawn around the presentation screen: a dark rounded
// band, so the screen reads as a device without copying any real product.
import type { Canvas, CanvasKit, Paint } from 'canvaskit-wasm';
import type { Rect } from '../../document/geometry/rect';
import { setPaintColor } from '../../render/draw/paintColor';

const BEZEL_PX = 12;
const OUTER_RADIUS_PX = 28;
const INNER_RADIUS_PX = 18;
const BEZEL_COLOR = '#2b2b2b';
const EDGE_COLOR = '#4a4a4a';

export function drawDeviceFrame(canvasKit: CanvasKit, canvas: Canvas, paint: Paint, screen: Rect) {
  const outer = canvasKit.RRectXY(
    canvasKit.XYWHRect(
      screen.x - BEZEL_PX,
      screen.y - BEZEL_PX,
      screen.width + BEZEL_PX * 2,
      screen.height + BEZEL_PX * 2,
    ),
    OUTER_RADIUS_PX,
    OUTER_RADIUS_PX,
  );
  paint.setStyle(canvasKit.PaintStyle.Fill);
  setPaintColor(canvasKit, paint, BEZEL_COLOR, 1);
  canvas.drawRRect(outer, paint);
  paint.setStyle(canvasKit.PaintStyle.Stroke);
  paint.setStrokeWidth(1);
  setPaintColor(canvasKit, paint, EDGE_COLOR, 1);
  canvas.drawRRect(outer, paint);
}

/** The screen's rounded corners, used to clip what is drawn inside the device. */
export function screenClip(canvasKit: CanvasKit, screen: Rect) {
  return canvasKit.RRectXY(
    canvasKit.XYWHRect(screen.x, screen.y, screen.width, screen.height),
    INNER_RADIUS_PX,
    INNER_RADIUS_PX,
  );
}
