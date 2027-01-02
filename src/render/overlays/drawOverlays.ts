// Draws every editor mark on top of the design, in screen pixels: grids, hover, frame
// names and Ready for dev badges, smart guides, the selection box (or a path's points while they are edited) and
// the selection rectangle. In Prototype mode the selection has no handles, and links are
// drawn instead; in Inspect mode, measurements to the hovered layer.
import { isWholeElement } from '../../whiteboard/model/textHolders';
import type { DxhDocument } from '../../document/documentModel';
import { childIdsOf } from '../../document/nodes/nodeTree';
import { selectionFrame } from '../../editor/selection/selectionFrame';
import type { SceneIndex } from '../scene/sceneIndex';
import { visiblePageRect, type ViewportSize } from '../../editor/camera/camera';
import { drawLayoutGrids, drawPixelGrid } from './drawGrids';
import { drawFrameLabels, drawGuides } from './drawGuides';
import { drawHover, drawMarquee, drawSelectionFrame, drawSelectionOutline } from './drawSelection';
import { drawPrototypeMarks } from '../../prototype/overlays/drawLinks';
import { drawInspectMarks } from '../../inspect/measure/measureOverlay';
import { drawVoteDots } from '../../whiteboard/voting/drawVoteDots';
import { drawReadyBadges } from '../../inspect/readyForDev/drawReadyBadges';
import { isReadyForDev } from '../../inspect/readyForDev/readyCommands';
import { drawTextEditing } from './drawTextEditing';
import { drawVectorPoints } from './drawVectorPoints';
import type { OverlayState } from './overlayTypes';
import type { ScreenPainter } from './screenPainter';

/** The marks that depend on what the editor is doing: typing, point editing or a mode. */
function drawModeMarks(
  painter: ScreenPainter,
  scene: SceneIndex,
  document: DxhDocument,
  overlay: OverlayState,
): void {
  const { colors } = overlay;
  if (overlay.textEdit) {
    drawTextEditing(painter, scene, overlay.textEdit, colors);
  } else if (overlay.pointEdit) {
    drawVectorPoints(painter, scene, overlay.pointEdit, colors);
  } else if (overlay.inspect) {
    const { hoveredId, selectedIds } = overlay;
    drawInspectMarks(painter, document, scene, {
      overlay: overlay.inspect,
      selectedIds,
      hoveredId,
      colors,
    });
  } else if (overlay.prototype) {
    const frame = selectionFrame(scene, overlay.selectedIds);
    if (frame) drawSelectionOutline(painter, frame, colors);
    const prototype = { overlay: overlay.prototype, colors };
    drawPrototypeMarks(painter, document, scene, overlay.selectedIds, prototype);
  } else {
    const frame = selectionFrame(scene, overlay.selectedIds);
    if (frame) drawSelectionFrame(painter, frame, colors);
  }
}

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
  const measures = overlay.inspect !== null && selected.size > 0;
  if (overlay.hoveredId && !selected.has(overlay.hoveredId) && !measures) {
    drawHover(painter, scene, overlay.hoveredId, colors);
  }
  // Sticky notes and board shapes are frames too, but titles above them would be noise.
  const topLevelFrames = childIdsOf(document, pageId).filter((id) => {
    const node = document.nodes[id];
    return node?.type === 'frame' && !isWholeElement(node);
  });
  drawFrameLabels(painter, scene, topLevelFrames, selected, colors);
  if (document.type === 'board') drawVoteDots(painter, scene, visible);
  else {
    const readyFrames = topLevelFrames.filter((id) => isReadyForDev(document.nodes[id]));
    drawReadyBadges(painter, scene, readyFrames, colors);
  }
  drawGuides(painter, overlay.guides, colors);
  drawModeMarks(painter, scene, document, overlay);
  if (overlay.marquee) drawMarquee(painter, overlay.marquee, colors);
}
