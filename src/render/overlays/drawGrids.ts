// Draws the pixel grid (when zoomed in far enough to see single pixels) and each frame's
// layout grids (columns, rows or a square grid).
import type { Canvas } from 'canvaskit-wasm';
import type { Rect } from '../../document/geometry/rect';
import type { LayoutGrid } from '../../document/nodes/nodeTypes';
import { setPaintColor, toSkMatrix } from '../draw/paintColor';
import type { OverlayColors } from '../canvasColors';
import type { SceneItem } from '../scene/sceneIndex';
import { drawScreenLine, strokeStyle, toScreen, type ScreenPainter } from './screenPainter';

/** The pixel grid appears from 800% zoom, where each pixel is 8 screen pixels wide. */
export const PIXEL_GRID_MIN_ZOOM = 8;

export function drawPixelGrid(painter: ScreenPainter, visible: Rect, colors: OverlayColors): void {
  if (painter.camera.zoom < PIXEL_GRID_MIN_ZOOM) return;
  strokeStyle(painter, colors.pixelGrid);
  const right = visible.x + visible.width;
  const bottom = visible.y + visible.height;
  for (let x = Math.floor(visible.x); x <= right; x += 1) {
    drawScreenLine(
      painter,
      toScreen(painter, { x, y: visible.y }),
      toScreen(painter, { x, y: bottom }),
    );
  }
  for (let y = Math.floor(visible.y); y <= bottom; y += 1) {
    drawScreenLine(
      painter,
      toScreen(painter, { x: visible.x, y }),
      toScreen(painter, { x: right, y }),
    );
  }
}

/** Column or row bands across `length`, as [start, size] pairs. */
export function layoutBands(
  count: number,
  gutter: number,
  margin: number,
  length: number,
): [number, number][] {
  const bandSize = (length - margin * 2 - gutter * (count - 1)) / count;
  if (bandSize <= 0) return [];
  return Array.from({ length: count }, (_, index) => [
    margin + index * (bandSize + gutter),
    bandSize,
  ]);
}

function drawBands(
  painter: ScreenPainter,
  canvas: Canvas,
  grid: LayoutGrid,
  item: SceneItem,
): void {
  const { width, height } = item.node;
  if (grid.type === 'grid') {
    for (let x = grid.size; x < width; x += grid.size)
      canvas.drawLine(x, 0, x, height, painter.paint);
    for (let y = grid.size; y < height; y += grid.size)
      canvas.drawLine(0, y, width, y, painter.paint);
    return;
  }
  const isColumns = grid.type === 'columns';
  for (const [start, size] of layoutBands(
    grid.count,
    grid.gutter,
    grid.margin,
    isColumns ? width : height,
  )) {
    const rect = isColumns
      ? painter.canvasKit.XYWHRect(start, 0, size, height)
      : painter.canvasKit.XYWHRect(0, start, width, size);
    canvas.drawRect(rect, painter.paint);
  }
}

export function drawLayoutGrids(painter: ScreenPainter, items: readonly SceneItem[]): void {
  const { canvas, canvasKit, paint, camera } = painter;
  for (const item of items) {
    if (item.node.type !== 'frame') continue;
    for (const grid of item.node.layoutGrids) {
      if (!grid.visible) continue;
      canvas.save();
      canvas.translate(camera.offsetX, camera.offsetY);
      canvas.scale(camera.zoom, camera.zoom);
      canvas.concat(toSkMatrix(item.matrix));
      paint.setStyle(
        grid.type === 'grid' ? canvasKit.PaintStyle.Stroke : canvasKit.PaintStyle.Fill,
      );
      paint.setStrokeWidth(0);
      setPaintColor(canvasKit, paint, grid.color, grid.opacity);
      drawBands(painter, canvas, grid, item);
      canvas.restore();
    }
  }
}
