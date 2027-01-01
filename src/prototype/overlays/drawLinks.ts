// Draws Prototype mode's marks over the design, in screen pixels: an arrow for every link
// on the page (the selected layers' links stronger), the dot on the selected layer that
// people drag to make a link, and the link being dragged with its target frame outlined.
import type { DxhDocument } from '../../document/documentModel';
import type { Point } from '../../document/geometry/matrix';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { OverlayColors } from '../../render/canvasColors';
import {
  drawPagePolygon,
  fillStyle,
  strokeStyle,
  toScreen,
  type ScreenPainter,
} from '../../render/overlays/screenPainter';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import { rectCorners } from '../../document/geometry/rect';
import type { LinkDrag } from '../editing/prototypeMode';
import { linkEndPoint, linkHandlePoint, pageLinks } from '../editing/linkGeometry';

export const LINK_HANDLE_RADIUS_PX = 6;
const ARROW_HEAD_PX = 8;
const MIN_BEND_PX = 40;
const HALF = 0.5;
const FAINT_ALPHA = 0.45;
const STRONG_STROKE_PX = 2;
const FAINT_STROKE_PX = 1.5;
const TARGET_STROKE_PX = 2;

export interface PrototypeOverlay {
  readonly linkDrag: LinkDrag | null;
}

/** A curve that leaves and arrives horizontally, with an arrow head at `to`. */
function drawArrow(painter: ScreenPainter, from: Point, to: Point, width: number, alpha: number) {
  const { canvasKit, canvas, paint } = painter;
  const bend = Math.max(MIN_BEND_PX, Math.abs(to.x - from.x) * HALF);
  const arrivesLeft = to.x >= from.x;
  const end = arrivesLeft ? -1 : 1;
  const path = new canvasKit.PathBuilder()
    .moveTo(from.x, from.y)
    .cubicTo(from.x + bend, from.y, to.x + end * bend, to.y, to.x, to.y)
    .detachAndDelete();
  paint.setStrokeWidth(width);
  paint.setAlphaf(alpha);
  canvas.drawPath(path, paint);
  path.delete();
  const back = to.x + end * ARROW_HEAD_PX;
  const head = new canvasKit.PathBuilder()
    .addPolygon(
      [to.x, to.y, back, to.y - ARROW_HEAD_PX * HALF, back, to.y + ARROW_HEAD_PX * HALF],
      true,
    )
    .detachAndDelete();
  paint.setStyle(canvasKit.PaintStyle.Fill);
  canvas.drawPath(head, paint);
  paint.setStyle(canvasKit.PaintStyle.Stroke);
  head.delete();
}

function drawPageLinks(
  painter: ScreenPainter,
  document: DxhDocument,
  scene: SceneIndex,
  selected: ReadonlySet<NodeId>,
  colors: OverlayColors,
) {
  for (const link of pageLinks(document, scene)) {
    const start = linkHandlePoint(scene, link.fromId);
    const target = scene.get(link.toId);
    if (!start || !target) continue;
    const isStrong = selected.has(link.fromId);
    strokeStyle(painter, colors.selection);
    const to = toScreen(painter, linkEndPoint(start, target.bounds));
    const width = isStrong ? STRONG_STROKE_PX : FAINT_STROKE_PX;
    drawArrow(painter, toScreen(painter, start), to, width, isStrong ? 1 : FAINT_ALPHA);
  }
}

function drawHandle(painter: ScreenPainter, at: Point, colors: OverlayColors) {
  const center = toScreen(painter, at);
  fillStyle(painter, colors.handleFill);
  painter.canvas.drawCircle(center.x, center.y, LINK_HANDLE_RADIUS_PX, painter.paint);
  strokeStyle(painter, colors.selection, STRONG_STROKE_PX);
  painter.canvas.drawCircle(center.x, center.y, LINK_HANDLE_RADIUS_PX, painter.paint);
}

function drawDrag(
  painter: ScreenPainter,
  scene: SceneIndex,
  drag: LinkDrag,
  colors: OverlayColors,
) {
  const start = linkHandlePoint(scene, drag.fromId);
  if (!start) return;
  const target = drag.targetId ? scene.get(drag.targetId) : undefined;
  strokeStyle(painter, colors.selection, TARGET_STROKE_PX);
  if (target) drawPagePolygon(painter, rectCorners(target.bounds));
  const end = target ? linkEndPoint(start, target.bounds) : drag.pointer;
  drawArrow(painter, toScreen(painter, start), toScreen(painter, end), STRONG_STROKE_PX, 1);
  drawHandle(painter, start, colors);
}

export function drawPrototypeMarks(
  painter: ScreenPainter,
  document: DxhDocument,
  scene: SceneIndex,
  selectedIds: readonly NodeId[],
  { overlay, colors }: { overlay: PrototypeOverlay; colors: OverlayColors },
): void {
  drawPageLinks(painter, document, scene, new Set(selectedIds), colors);
  if (overlay.linkDrag) {
    drawDrag(painter, scene, overlay.linkDrag, colors);
    return;
  }
  const [only] = selectedIds;
  const handle = selectedIds.length === 1 && only ? linkHandlePoint(scene, only) : null;
  if (handle) drawHandle(painter, handle, colors);
}
