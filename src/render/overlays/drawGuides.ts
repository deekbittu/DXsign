// Draws smart guides (lines where edges line up) and the names above top-level frames.
import { applyToPoint } from '../../document/geometry/matrix';
import type { SnapGuide } from '../../editor/snapping/snapTypes';
import type { OverlayColors } from '../canvasColors';
import type { SceneIndex } from '../scene/sceneIndex';
import {
  drawScreenLine,
  drawScreenText,
  strokeStyle,
  toScreen,
  type ScreenPainter,
} from './screenPainter';

const FRAME_LABEL_GAP_PX = 6;

export function drawGuides(
  painter: ScreenPainter,
  guides: readonly SnapGuide[],
  colors: OverlayColors,
): void {
  strokeStyle(painter, colors.guide);
  for (const guide of guides) {
    const from =
      guide.axis === 'x'
        ? { x: guide.position, y: guide.from }
        : { x: guide.from, y: guide.position };
    const to =
      guide.axis === 'x' ? { x: guide.position, y: guide.to } : { x: guide.to, y: guide.position };
    drawScreenLine(painter, toScreen(painter, from), toScreen(painter, to));
  }
}

/** Names of frames that sit directly on the page, drawn just above their top-left corner. */
export function drawFrameLabels(
  painter: ScreenPainter,
  scene: SceneIndex,
  frameIds: readonly string[],
  selectedIds: ReadonlySet<string>,
  colors: OverlayColors,
): void {
  for (const id of frameIds) {
    const item = scene.get(id);
    if (!item) continue;
    const corner = toScreen(painter, applyToPoint(item.matrix, { x: 0, y: 0 }));
    const color = selectedIds.has(id) ? colors.selection : colors.label;
    drawScreenText(
      painter,
      item.node.name,
      { x: corner.x, y: corner.y - FRAME_LABEL_GAP_PX },
      color,
    );
  }
}
