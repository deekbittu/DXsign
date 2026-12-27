// Marks drawn while typing into a text layer: the box outline, the selected text and the
// caret. They are drawn over the design in screen pixels.
import { applyToPoint, type Matrix, type Point } from '../../document/geometry/matrix';
import { frameCorners } from '../../editor/selection/selectionFrame';
import type { TextRange } from '../../editor/text/textEditState';
import type { OverlayColors } from '../canvasColors';
import type { SceneIndex } from '../scene/sceneIndex';
import { caretBox, selectionRects } from '../text/textCaret';
import { layoutText } from '../text/textLayout';
import {
  drawPagePolygon,
  drawScreenLine,
  fillStyle,
  strokeStyle,
  toScreen,
  type ScreenPainter,
} from './screenPainter';

const SELECTION_ALPHA = 0.3;
const CARET_WIDTH_PX = 1.5;

export interface TextEditOverlay {
  readonly layerId: string;
  readonly selection: TextRange;
}

function pageCorners(matrix: Matrix, x: number, y: number, width: number, height: number) {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ].map((point) => applyToPoint(matrix, point));
}

export function drawTextEditing(
  painter: ScreenPainter,
  scene: SceneIndex,
  edit: TextEditOverlay,
  colors: OverlayColors,
): void {
  const item = scene.get(edit.layerId);
  if (item?.node.type !== 'text') return;
  const { node, matrix } = item;
  strokeStyle(painter, colors.selection);
  drawPagePolygon(
    painter,
    frameCorners({ matrix, width: node.width, height: node.height, rotation: 0 }),
  );
  const layout = layoutText(node);
  if (!layout) return;
  const { start, end } = edit.selection;
  if (start !== end) {
    fillStyle(painter, colors.selection, SELECTION_ALPHA);
    for (const rect of selectionRects(layout, start, end)) {
      drawPagePolygon(painter, pageCorners(matrix, rect.x, rect.y, rect.width, rect.height));
    }
    return;
  }
  const caret = caretBox(layout, node.characters, end);
  const top: Point = toScreen(painter, applyToPoint(matrix, { x: caret.x, y: caret.y }));
  const bottom = toScreen(painter, applyToPoint(matrix, { x: caret.x, y: caret.y + caret.height }));
  strokeStyle(painter, colors.selection, CARET_WIDTH_PX);
  drawScreenLine(painter, top, bottom);
}
