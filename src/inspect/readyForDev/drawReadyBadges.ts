// Draws a green "Ready for dev" badge just above the top-right corner of every marked
// frame on the page, in every mode, so finished screens stand out on the canvas.
import { applyToPoint } from '../../document/geometry/matrix';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { OverlayColors } from '../../render/canvasColors';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import {
  drawScreenText,
  fillStyle,
  measureText,
  toScreen,
  type ScreenPainter,
} from '../../render/overlays/screenPainter';
import { messages } from '../../ui/messages';

const BADGE_HEIGHT_PX = 16;
const BADGE_GAP_PX = 3;
const BADGE_PADDING_PX = 5;
const BADGE_BASELINE_PX = 12;
const BADGE_RADIUS_PX = 8;

export function drawReadyBadges(
  painter: ScreenPainter,
  scene: SceneIndex,
  frameIds: readonly NodeId[],
  colors: OverlayColors,
): void {
  const label = messages.inspect.ready.badge;
  const width = measureText(painter, label) + BADGE_PADDING_PX * 2;
  for (const id of frameIds) {
    const item = scene.get(id);
    if (!item) continue;
    const corner = toScreen(painter, applyToPoint(item.matrix, { x: item.node.width, y: 0 }));
    const top = corner.y - BADGE_GAP_PX - BADGE_HEIGHT_PX;
    const left = corner.x - width;
    fillStyle(painter, colors.ready);
    const rect = painter.canvasKit.XYWHRect(left, top, width, BADGE_HEIGHT_PX);
    painter.canvas.drawRRect(
      painter.canvasKit.RRectXY(rect, BADGE_RADIUS_PX, BADGE_RADIUS_PX),
      painter.paint,
    );
    const at = { x: left + BADGE_PADDING_PX, y: top + BADGE_BASELINE_PX };
    drawScreenText(painter, label, at, colors.handleFill);
  }
}
