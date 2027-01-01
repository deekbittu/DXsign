// The move tool (V): click to select (Shift adds, Ctrl/Cmd picks the deepest layer), drag
// layers to move them, drag handles to resize, drag just outside a corner to rotate, and
// drag on empty canvas to select with a rectangle. While a vector is open for point
// editing, presses go to its points first (see pointEditTool). In Prototype mode there are
// no resize handles; the dot on the selected layer drags out a prototype link instead.
import { useEditorStore } from '../editorStore';
import { hitTestPoint } from '../selection/hitTest';
import { hitTestFrame, resizeCursor } from '../selection/handleHitTest';
import { selectionFrame } from '../selection/selectionFrame';
import { currentDocument, syncedScene } from './editorContext';
import { startMarqueeSession } from './marqueeSession';
import { pressPointEdit } from './pointEditTool';
import { isEditingText } from '../text/textEditing';
import { pressWhileEditingText } from '../text/textPointer';
import { usePointEditStore } from '../vector/pointEditState';
import { startLayoutReorderSession, sharedAutoLayoutParent } from './layoutReorderSession';
import { startMoveSession } from './moveSession';
import { startResizeSession } from './resizeSession';
import { startRotateSession } from './rotateSession';
import type { PointerInfo, Tool, ToolSession } from './toolTypes';
import { linkHandleAt, startLinkDragSession } from '../../prototype/editing/linkDragSession';
import { isPrototypeMode } from '../../prototype/editing/prototypeMode';

const ROTATE_CURSOR = 'alias';
const LINK_CURSOR = 'crosshair';
/** How far from a thin shape, in screen pixels, a click still picks it. */
const HIT_TOLERANCE_PX = 4;

function layerAt(info: PointerInfo) {
  const tolerance = HIT_TOLERANCE_PX / useEditorStore.getState().camera.zoom;
  return hitTestPoint(currentDocument(), syncedScene(), info.page, info.commandKey, tolerance);
}

/** Resize and rotate handles; Prototype mode has none. */
function frameHitAt(info: PointerInfo) {
  if (isPrototypeMode()) return null;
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
    if (usePointEditStore.getState().layerId) return 'default';
    if (isEditingText()) return 'text';
    if (linkHandleAt(info)) return LINK_CURSOR;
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
    if (isEditingText()) {
      const textSession = pressWhileEditingText(info);
      if (textSession !== undefined) return textSession;
    }
    if (usePointEditStore.getState().layerId) {
      const pointSession = pressPointEdit(info);
      if (pointSession !== undefined) return pointSession;
    }
    const linkFrom = linkHandleAt(info);
    if (linkFrom) return startLinkDragSession(linkFrom, info);
    const { selectedIds } = useEditorStore.getState();
    const frameHit = frameHitAt(info);
    if (frameHit?.hit.kind === 'resize')
      return startResizeSession(selectedIds, frameHit.frame, frameHit.hit.handle);
    if (frameHit?.hit.kind === 'rotate')
      return startRotateSession(selectedIds, frameHit.frame, info);
    const dragIds = selectFromClick(info);
    if (dragIds) {
      const layoutFrame = sharedAutoLayoutParent(currentDocument(), dragIds);
      return layoutFrame
        ? startLayoutReorderSession(dragIds, layoutFrame, info)
        : startMoveSession(dragIds, info);
    }
    if (!info.shiftKey) useEditorStore.getState().select([]);
    return startMarqueeSession(info, info.shiftKey ? useEditorStore.getState().selectedIds : []);
  },
};
