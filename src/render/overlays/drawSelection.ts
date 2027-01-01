// Draws the hover outline, the selection box with its handles and size label, and the
// selection rectangle while dragging on empty canvas.
import type { Rect } from '../../document/geometry/rect';
import { rectCorners } from '../../document/geometry/rect';
import {
  frameCorners,
  HANDLE_IDS,
  handlePosition,
  type SelectionFrame,
} from '../../editor/selection/selectionFrame';
import type { SceneIndex } from '../scene/sceneIndex';
import type { OverlayColors } from '../canvasColors';
import { framePoint } from '../../editor/selection/selectionFrame';
import {
  drawPagePolygon,
  drawScreenText,
  fillStyle,
  measureText,
  strokeStyle,
  toScreen,
  type ScreenPainter,
} from './screenPainter';

export const HANDLE_SIZE_PX = 8;
const SIZE_LABEL_GAP_PX = 8;
const SIZE_LABEL_PADDING_PX = 4;
const SIZE_LABEL_HEIGHT_PX = 16;
const LABEL_BASELINE_PX = 12;
const MARQUEE_FILL_ALPHA = 0.1;
const HOVER_STROKE_PX = 1.5;
const HALF = 0.5;

export function drawHover(
  painter: ScreenPainter,
  scene: SceneIndex,
  id: string,
  colors: OverlayColors,
): void {
  const item = scene.get(id);
  if (!item) return;
  strokeStyle(painter, colors.selection, HOVER_STROKE_PX);
  drawPagePolygon(
    painter,
    frameCorners({
      matrix: item.matrix,
      width: item.node.width,
      height: item.node.height,
      rotation: 0,
    }),
  );
}

function drawHandles(painter: ScreenPainter, frame: SelectionFrame, colors: OverlayColors): void {
  for (const handle of HANDLE_IDS) {
    const center = toScreen(painter, handlePosition(frame, handle));
    const rect = painter.canvasKit.XYWHRect(
      center.x - HANDLE_SIZE_PX * HALF,
      center.y - HANDLE_SIZE_PX * HALF,
      HANDLE_SIZE_PX,
      HANDLE_SIZE_PX,
    );
    fillStyle(painter, colors.handleFill);
    painter.canvas.drawRect(rect, painter.paint);
    strokeStyle(painter, colors.selection);
    painter.canvas.drawRect(rect, painter.paint);
  }
}

function formatSize(value: number): string {
  const DECIMALS = 2;
  return String(Number(value.toFixed(DECIMALS)));
}

/** The "width × height" label under a selection box. */
export function drawSizeLabel(
  painter: ScreenPainter,
  frame: SelectionFrame,
  colors: OverlayColors,
): void {
  const text = `${formatSize(frame.width)} × ${formatSize(frame.height)}`;
  const corners = frameCorners(frame).map((corner) => toScreen(painter, corner));
  const bottom = Math.max(...corners.map((corner) => corner.y));
  const centerX = toScreen(painter, framePoint(frame, HALF, HALF)).x;
  const width = measureText(painter, text) + SIZE_LABEL_PADDING_PX * 2;
  const top = bottom + SIZE_LABEL_GAP_PX;
  fillStyle(painter, colors.selection);
  painter.canvas.drawRRect(
    painter.canvasKit.RRectXY(
      painter.canvasKit.XYWHRect(centerX - width * HALF, top, width, SIZE_LABEL_HEIGHT_PX),
      2,
      2,
    ),
    painter.paint,
  );
  drawScreenText(
    painter,
    text,
    { x: centerX - width * HALF + SIZE_LABEL_PADDING_PX, y: top + LABEL_BASELINE_PX },
    colors.handleFill,
  );
}

/** The selection box alone, without handles or size, for Prototype mode. */
export function drawSelectionOutline(
  painter: ScreenPainter,
  frame: SelectionFrame,
  colors: OverlayColors,
): void {
  strokeStyle(painter, colors.selection);
  drawPagePolygon(painter, frameCorners(frame));
}

export function drawSelectionFrame(
  painter: ScreenPainter,
  frame: SelectionFrame,
  colors: OverlayColors,
): void {
  strokeStyle(painter, colors.selection);
  drawPagePolygon(painter, frameCorners(frame));
  drawHandles(painter, frame, colors);
  drawSizeLabel(painter, frame, colors);
}

export function drawMarquee(painter: ScreenPainter, marquee: Rect, colors: OverlayColors): void {
  const corners = rectCorners(marquee);
  fillStyle(painter, colors.selection, MARQUEE_FILL_ALPHA);
  drawPagePolygon(painter, corners);
  strokeStyle(painter, colors.selection);
  drawPagePolygon(painter, corners);
}
