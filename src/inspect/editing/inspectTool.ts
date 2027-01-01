// How the canvas answers the pointer in Inspect mode. Nothing moves or resizes: a click
// selects the deepest layer under the pointer (Shift adds it), a click on empty canvas
// clears the selection, and pointing at another layer measures to it. Alt measures to
// the selected layer's parent instead.
import { useEditorStore } from '../../editor/editorStore';
import { hitTestPoint } from '../../editor/selection/hitTest';
import { currentDocument, syncedScene } from '../../editor/tools/editorContext';
import type { PointerInfo, Tool } from '../../editor/tools/toolTypes';
import { useInspectStore } from './inspectState';

/** How far from a thin shape, in screen pixels, the pointer still picks it. */
const HIT_TOLERANCE_PX = 4;

function layerAt(info: PointerInfo) {
  const tolerance = HIT_TOLERANCE_PX / useEditorStore.getState().camera.zoom;
  return hitTestPoint(currentDocument(), syncedScene(), info.page, true, tolerance);
}

function addOrRemove(selectedIds: readonly string[], id: string): string[] {
  return selectedIds.includes(id)
    ? selectedIds.filter((selected) => selected !== id)
    : [...selectedIds, id];
}

export const inspectTool: Tool = {
  hover(info) {
    useInspectStore.getState().setMeasureToParent(info.altKey);
    useEditorStore.getState().setHovered(layerAt(info)?.id ?? null);
    return 'default';
  },
  press(info) {
    const editor = useEditorStore.getState();
    const node = layerAt(info);
    if (!node) {
      if (!info.shiftKey) editor.select([]);
      return null;
    }
    editor.select(info.shiftKey ? addOrRemove(editor.selectedIds, node.id) : [node.id]);
    return null;
  },
};
