// Draws a vector layer's path outline, its points and, for the selected point, its curve
// handles, while the layer is open for point editing. All marks are in screen pixels.
import { applyToPoint, type Matrix, type Point } from '../../document/geometry/matrix';
import { flattenPath } from '../../document/geometry/vectorGeometry';
import type { VectorPoint } from '../../document/nodes/nodeTypes';
import type { PointRef } from '../../editor/vector/pointEditState';
import type { OverlayColors } from '../canvasColors';
import type { SceneIndex } from '../scene/sceneIndex';
import {
  drawScreenLine,
  fillStyle,
  strokeStyle,
  toScreen,
  type ScreenPainter,
} from './screenPainter';

const POINT_SIZE_PX = 7;
const HANDLE_RADIUS_PX = 3.5;
const HALF = 0.5;

interface PointEditOverlay {
  readonly layerId: string;
  readonly selected: PointRef | null;
}

function drawPointMark(
  painter: ScreenPainter,
  at: Point,
  selected: boolean,
  colors: OverlayColors,
) {
  const rect = painter.canvasKit.XYWHRect(
    at.x - POINT_SIZE_PX * HALF,
    at.y - POINT_SIZE_PX * HALF,
    POINT_SIZE_PX,
    POINT_SIZE_PX,
  );
  fillStyle(painter, selected ? colors.selection : colors.handleFill);
  painter.canvas.drawRect(rect, painter.paint);
  strokeStyle(painter, colors.selection);
  painter.canvas.drawRect(rect, painter.paint);
}

function drawHandleMarks(
  painter: ScreenPainter,
  matrix: Matrix,
  point: VectorPoint,
  colors: OverlayColors,
) {
  const anchor = toScreen(painter, applyToPoint(matrix, point));
  for (const handle of [point.handleIn, point.handleOut]) {
    if (!handle) continue;
    const end = toScreen(painter, applyToPoint(matrix, handle));
    strokeStyle(painter, colors.selection);
    drawScreenLine(painter, anchor, end);
    fillStyle(painter, colors.handleFill);
    painter.canvas.drawCircle(end.x, end.y, HANDLE_RADIUS_PX, painter.paint);
    strokeStyle(painter, colors.selection);
    painter.canvas.drawCircle(end.x, end.y, HANDLE_RADIUS_PX, painter.paint);
  }
}

function drawOutline(
  painter: ScreenPainter,
  matrix: Matrix,
  points: readonly Point[],
  closed: boolean,
) {
  const screen = points.flatMap((point) => {
    const at = toScreen(painter, applyToPoint(matrix, point));
    return [at.x, at.y];
  });
  const path = new painter.canvasKit.PathBuilder().addPolygon(screen, closed).detachAndDelete();
  painter.canvas.drawPath(path, painter.paint);
  path.delete();
}

export function drawVectorPoints(
  painter: ScreenPainter,
  scene: SceneIndex,
  edit: PointEditOverlay,
  colors: OverlayColors,
): void {
  const item = scene.get(edit.layerId);
  if (item?.node.type !== 'vector') return;
  const { matrix, node } = item;
  strokeStyle(painter, colors.selection);
  for (const path of node.paths) drawOutline(painter, matrix, flattenPath(path), path.closed);
  const selectedPoint =
    edit.selected && node.paths[edit.selected.path]?.points[edit.selected.point];
  if (selectedPoint) drawHandleMarks(painter, matrix, selectedPoint, colors);
  for (const [pathIndex, path] of node.paths.entries()) {
    for (const [index, point] of path.points.entries()) {
      const isSelected = edit.selected?.path === pathIndex && edit.selected.point === index;
      drawPointMark(painter, toScreen(painter, applyToPoint(matrix, point)), isSelected, colors);
    }
  }
}
