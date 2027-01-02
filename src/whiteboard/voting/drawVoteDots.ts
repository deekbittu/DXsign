// Draws a round badge with the vote count at the top-left corner of every voted sticky
// note and shape on the page, so votes show at a glance. The badge is screen-sized, like
// other canvas marks, and is not part of the board's look when exported.
import type { DxhDocument } from '../../document/documentModel';
import { applyToPoint } from '../../document/geometry/matrix';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import {
  drawScreenText,
  fillStyle,
  measureText,
  toScreen,
  type ScreenPainter,
} from '../../render/overlays/screenPainter';
import { votedElements } from './votes';

const DOT_RADIUS_PX = 11;
const DOT_COLOR = '#e5484d';
const COUNT_COLOR = '#ffffff';
const BASELINE_OFFSET_PX = 4;

export function drawVoteDots(
  painter: ScreenPainter,
  scene: SceneIndex,
  document: DxhDocument,
): void {
  for (const element of votedElements(document)) {
    const item = scene.get(element.id);
    if (!item) continue;
    const corner = toScreen(painter, applyToPoint(item.matrix, { x: 0, y: 0 }));
    const label = String(element.votes?.length ?? 0);
    fillStyle(painter, DOT_COLOR);
    painter.canvas.drawCircle(corner.x, corner.y, DOT_RADIUS_PX, painter.paint);
    const at = { x: corner.x - measureText(painter, label) / 2, y: corner.y + BASELINE_OFFSET_PX };
    drawScreenText(painter, label, at, COUNT_COLOR);
  }
}
