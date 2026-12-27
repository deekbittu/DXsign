// Draws every editor mark on top of the design, in screen pixels: grids, hover, frame
// names, smart guides, the selection box (or a path's points while they are edited) and
// the selection rectangle.
import type { DxhDocument } from '../../document/documentModel';
import { childIdsOf } from '../../document/nodes/nodeTree';
import { selectionFrame } from '../../editor/selection/selectionFrame';
import type { SceneIndex } from '../scene/sceneIndex';
import { visiblePageRect, type ViewportSize } from '../../editor/camera/camera';
import { drawLayoutGrids, drawPixelGrid } from './drawGrids';
import { drawFrameLabels, drawGuides } from './drawGuides';
import { drawHover, drawMarquee, drawSelectionFrame } from './drawSelection';
import { drawTextEditing } from './drawTextEditing';
import { drawVectorPoints } from './drawVectorPoints';
import type { OverlayState } from './overlayTypes';
import type { ScreenPainter } from './screenPainter';

export function drawOverlays(
  painter: ScreenPainter,
  scene: SceneIndex,
  document: DxhDocument,
  pageId: string,
  viewport: ViewportSize,
  overlay: OverlayState,
): void {
  const visible = visiblePageRect(painter.camera, viewport);
  const { colors } = overlay;
  if (overlay.view.showPixelGrid) drawPixelGrid(painter, visible, colors);
  if (overlay.view.showLayoutGrids) drawLayoutGrids(painter, scene.query(visible));
  const selected = new Set(overlay.selectedIds);
  if (overlay.hoveredId && !selected.has(overlay.hoveredId)) {
    drawHover(painter, scene, overlay.hoveredId, colors);
  }
  const topLevelFrames = childIdsOf(document, pageId).filter(
    (id) => document.nodes[id]?.type === 'frame',
  );
  drawFrameLabels(painter, scene, topLevelFrames, selected, colors);
  drawGuides(painter, overlay.guides, colors);
  if (overlay.textEdit) {
    drawTextEditing(painter, scene, overlay.textEdit, colors);
  } else if (overlay.pointEdit) {
    drawVectorPoints(painter, scene, overlay.pointEdit, colors);
  } else {
    const frame = selectionFrame(scene, overlay.selectedIds);
    if (frame) drawSelectionFrame(painter, frame, colors);
  }
  if (overlay.marquee) drawMarquee(painter, overlay.marquee, colors);
}
