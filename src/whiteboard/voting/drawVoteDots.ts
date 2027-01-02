// Draws a round badge with the vote count at the top-left corner of every voted sticky
// note and shape on the page, so votes show at a glance. The badge is screen-sized, like
// other canvas marks, and is not part of the board's look when exported.
import { applyToPoint } from '../../document/geometry/matrix';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import {
  drawScreenText,
  fillStyle,
  measureText,
  toScreen,
  type ScreenPainter,
} from '../../render/overlays/screenPainter';
import type { Rect } from '../../document/geometry/rect';
import { canBeVotedFor } from './votes';

const DOT_RADIUS_PX = 11;
const DOT_COLOR = '#e5484d';
const COUNT_COLOR = '#ffffff';
const BASELINE_OFFSET_PX = 4;

/** Draws the badges of the voted elements in `visible` (page coordinates). */
export function drawVoteDots(painter: ScreenPainter, scene: SceneIndex, visible: Rect): void {
  for (const item of scene.query(visible)) {
    const element = item.node;
    if (!canBeVotedFor(element) || (element.votes?.length ?? 0) === 0) continue;
    const corner = toScreen(painter, applyToPoint(item.matrix, { x: 0, y: 0 }));
    const label = String(element.votes?.length ?? 0);
    fillStyle(painter, DOT_COLOR);
    painter.canvas.drawCircle(corner.x, corner.y, DOT_RADIUS_PX, painter.paint);
    const at = { x: corner.x - measureText(painter, label) / 2, y: corner.y + BASELINE_OFFSET_PX };
    drawScreenText(painter, label, at, COUNT_COLOR);
  }
}
