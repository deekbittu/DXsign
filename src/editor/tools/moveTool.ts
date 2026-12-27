// The move tool (V): click to select (Shift adds, Ctrl/Cmd picks the deepest layer), drag
// layers to move them, drag handles to resize, drag just outside a corner to rotate, and
// drag on empty canvas to select with a rectangle.
import { useEditorStore } from '../editorStore';
import { hitTestPoint } from '../selection/hitTest';
import { hitTestFrame, resizeCursor } from '../selection/handleHitTest';
import { selectionFrame } from '../selection/selectionFrame';
import { currentDocument, syncedScene } from './editorContext';
import { startMarqueeSession } from './marqueeSession';
import { startMoveSession } from './moveSession';
import { startResizeSession } from './resizeSession';
import { startRotateSession } from './rotateSession';
import type { PointerInfo, Tool, ToolSession } from './toolTypes';

const ROTATE_CURSOR = 'alias';
/** How far from a thin shape, in screen pixels, a click still picks it. */
const HIT_TOLERANCE_PX = 4;

function layerAt(info: PointerInfo) {
  const tolerance = HIT_TOLERANCE_PX / useEditorStore.getState().camera.zoom;
  return hitTestPoint(currentDocument(), syncedScene(), info.page, info.commandKey, tolerance);
}

function frameHitAt(info: PointerInfo) {
  const { selectedIds, camera } = useEditorStore.getState();
  const frame = selectionFrame(syncedScene(), selectedIds);
  if (!frame) return null;
  const hit = hitTestFrame(frame, camera, info.page, info.screen);
  return hit ? { frame, hit } : null;
}

function selectFromClick(info: PointerInfo): readonly string[] | null {
  const editor = useEditorStore.getState();
  const node = layerAt(info);
  if (!node) return null;
  const isSelected = editor.selectedIds.includes(node.id);
  if (info.shiftKey) {
    const next = isSelected
      ? editor.selectedIds.filter((id) => id !== node.id)
      : [...editor.selectedIds, node.id];
    editor.select(next);
    return isSelected ? null : next;
  }
  if (!isSelected) editor.select([node.id]);
  return isSelected ? editor.selectedIds : [node.id];
}

export const moveTool: Tool = {
  hover(info) {
    const frameHit = frameHitAt(info);
    if (frameHit) {
      useEditorStore.getState().setHovered(null);
      return frameHit.hit.kind === 'rotate'
        ? ROTATE_CURSOR
        : resizeCursor(frameHit.hit.handle, frameHit.frame.rotation);
    }
    const node = layerAt(info);
    useEditorStore.getState().setHovered(node?.id ?? null);
    return 'default';
  },
  press(info): ToolSession | null {
    const { selectedIds } = useEditorStore.getState();
    const frameHit = frameHitAt(info);
    if (frameHit?.hit.kind === 'resize')
      return startResizeSession(selectedIds, frameHit.frame, frameHit.hit.handle);
    if (frameHit?.hit.kind === 'rotate')
      return startRotateSession(selectedIds, frameHit.frame, info);
    const dragIds = selectFromClick(info);
    if (dragIds) return startMoveSession(dragIds, info);
    if (!info.shiftKey) useEditorStore.getState().select([]);
    return startMarqueeSession(info, info.shiftKey ? useEditorStore.getState().selectedIds : []);
  },
};
