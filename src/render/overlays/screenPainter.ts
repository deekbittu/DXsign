// Small drawing helpers for the editor's own marks. They draw in screen pixels (not page
// units) so lines stay 1 pixel wide and labels stay readable at every zoom level.
import type { Canvas, CanvasKit, Font, Paint } from 'canvaskit-wasm';
import type { Point } from '../../document/geometry/matrix';
import { pageToScreen, type Camera } from '../../editor/camera/camera';
import { setPaintColor } from '../draw/paintColor';

export const LABEL_FONT_SIZE = 11;

export interface ScreenPainter {
  readonly canvasKit: CanvasKit;
  readonly canvas: Canvas;
  readonly paint: Paint;
  readonly font: Font;
  readonly camera: Camera;
}

export function toScreen(painter: ScreenPainter, point: Point): Point {
  return pageToScreen(painter.camera, point);
}

export function strokeStyle(painter: ScreenPainter, color: string, width = 1, alpha = 1): void {
  painter.paint.setStyle(painter.canvasKit.PaintStyle.Stroke);
  painter.paint.setStrokeWidth(width);
  setPaintColor(painter.canvasKit, painter.paint, color, alpha);
}

export function fillStyle(painter: ScreenPainter, color: string, alpha = 1): void {
  painter.paint.setStyle(painter.canvasKit.PaintStyle.Fill);
  setPaintColor(painter.canvasKit, painter.paint, color, alpha);
}

/** Draws a closed shape through page points, after current stroke or fill style. */
export function drawPagePolygon(painter: ScreenPainter, points: readonly Point[]): void {
  const flattened = points.flatMap((point) => {
    const screen = toScreen(painter, point);
    return [screen.x, screen.y];
  });
  const path = new painter.canvasKit.PathBuilder().addPolygon(flattened, true).detachAndDelete();
  painter.canvas.drawPath(path, painter.paint);
  path.delete();
}

export function drawScreenLine(painter: ScreenPainter, from: Point, to: Point): void {
  painter.canvas.drawLine(from.x, from.y, to.x, to.y, painter.paint);
}

export function measureText(painter: ScreenPainter, text: string): number {
  const glyphs = painter.font.getGlyphIDs(text);
  const widths = painter.font.getGlyphWidths(glyphs, painter.paint);
  return widths.reduce((sum, width) => sum + width, 0);
}

export function drawScreenText(
  painter: ScreenPainter,
  text: string,
  at: Point,
  color: string,
): void {
  fillStyle(painter, color);
  painter.canvas.drawText(text, at.x, at.y, painter.paint, painter.font);
}
