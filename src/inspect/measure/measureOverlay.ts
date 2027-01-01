// Draws Inspect mode's marks over the design, in screen pixels: the selection outline
// with its size, and, when another layer is hovered (or Alt measures to the parent), that
// layer's outline and red lines labelled with the distances between the two.
import type { DxhDocument } from '../../document/documentModel';
import type { Point } from '../../document/geometry/matrix';
import { rectCorners } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { selectionFrame } from '../../editor/selection/selectionFrame';
import type { OverlayColors } from '../../render/canvasColors';
import { drawSelectionOutline, drawSizeLabel } from '../../render/overlays/drawSelection';
import {
  drawPagePolygon,
  drawScreenLine,
  drawScreenText,
  fillStyle,
  measureText,
  strokeStyle,
  toScreen,
  type ScreenPainter,
} from '../../render/overlays/screenPainter';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import type { InspectOverlay } from '../editing/inspectState';
import { measureTarget } from './measureTarget';
import { formatDistance, measureBetween, type MeasureLine } from './spacing';

const HALF = 0.5;
const TICK_PX = 4;
const LABEL_PADDING_PX = 4;
const LABEL_HEIGHT_PX = 16;
const LABEL_BASELINE_PX = 12;
const LABEL_OFFSET_PX = 6;
const LABEL_RADIUS_PX = 2;
const EXTENSION_ALPHA = 0.6;

export interface InspectMarks {
  readonly overlay: InspectOverlay;
  readonly selectedIds: readonly NodeId[];
  readonly hoveredId: NodeId | null;
  readonly colors: OverlayColors;
}

/** Short bars across each end of a line, so touching lines still read as separate. */
function drawTicks(painter: ScreenPainter, from: Point, to: Point): void {
  const isVertical = Math.abs(to.x - from.x) < Math.abs(to.y - from.y);
  for (const end of [from, to]) {
    const start = isVertical ? { x: end.x - TICK_PX, y: end.y } : { x: end.x, y: end.y - TICK_PX };
    const stop = isVertical ? { x: end.x + TICK_PX, y: end.y } : { x: end.x, y: end.y + TICK_PX };
    drawScreenLine(painter, start, stop);
  }
}

/** The distance in a red pill beside the middle of its line. */
function drawLabel(
  painter: ScreenPainter,
  line: readonly [Point, Point],
  text: string,
  colors: OverlayColors,
) {
  const [from, to] = line;
  const isVertical = Math.abs(to.x - from.x) < Math.abs(to.y - from.y);
  const width = measureText(painter, text) + LABEL_PADDING_PX * 2;
  const middle = { x: (from.x + to.x) * HALF, y: (from.y + to.y) * HALF };
  const left = isVertical ? middle.x + LABEL_OFFSET_PX : middle.x - width * HALF;
  const top = isVertical ? middle.y - LABEL_HEIGHT_PX * HALF : middle.y + LABEL_OFFSET_PX;
  const { canvasKit } = painter;
  fillStyle(painter, colors.measure);
  const box = canvasKit.XYWHRect(left, top, width, LABEL_HEIGHT_PX);
  painter.canvas.drawRRect(canvasKit.RRectXY(box, LABEL_RADIUS_PX, LABEL_RADIUS_PX), painter.paint);
  drawScreenText(
    painter,
    text,
    { x: left + LABEL_PADDING_PX, y: top + LABEL_BASELINE_PX },
    colors.handleFill,
  );
}

function drawMeasureLine(painter: ScreenPainter, measure: MeasureLine, colors: OverlayColors) {
  const from = toScreen(painter, measure.from);
  const to = toScreen(painter, measure.to);
  strokeStyle(painter, colors.measure);
  drawScreenLine(painter, from, to);
  drawTicks(painter, from, to);
  drawLabel(painter, [from, to], formatDistance(measure.distance), colors);
}

export function drawInspectMarks(
  painter: ScreenPainter,
  document: DxhDocument,
  scene: SceneIndex,
  marks: InspectMarks,
): void {
  const { colors } = marks;
  const frame = selectionFrame(scene, marks.selectedIds);
  if (frame) drawSelectionOutline(painter, frame, colors);
  const target = measureTarget(document, scene, {
    selectedIds: marks.selectedIds,
    hoveredId: marks.hoveredId,
    measureToParent: marks.overlay.measureToParent,
  });
  if (!target?.other) {
    if (frame) drawSizeLabel(painter, frame, colors);
    return;
  }
  strokeStyle(painter, colors.measure);
  drawPagePolygon(painter, rectCorners(target.other));
  const measurement = measureBetween(target.selected, target.other);
  strokeStyle(painter, colors.measure, 1, EXTENSION_ALPHA);
  for (const [from, to] of measurement.extensions) {
    drawScreenLine(painter, toScreen(painter, from), toScreen(painter, to));
  }
  for (const measure of measurement.lines) drawMeasureLine(painter, measure, colors);
}
