// Text tool (T): click to start typing a line that grows as you type (auto width), or drag
// a box to type text that wraps at its width (auto height). Clicking an existing text layer
// edits it. While editing, the move tool places the caret or selects text (textPointer).
import { createText } from '../../document/nodes/createNode';
import type { TextNode } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../editorStore';
import { hitTestPoint } from '../selection/hitTest';
import { startTextEditing } from '../text/textEditing';
import { currentDocument, showPreview, syncedScene } from './editorContext';
import { parentFrameAt, placementIn, snapPoint } from './shapeTool';
import { hasDragged, type PointerInfo, type Tool, type ToolSession } from './toolTypes';

/** How far from a text layer, in screen pixels, a click still picks it. */
const HIT_TOLERANCE_PX = 2;

export function textLayerAt(info: PointerInfo): TextNode | null {
  const tolerance = HIT_TOLERANCE_PX / useEditorStore.getState().camera.zoom;
  const node = hitTestPoint(currentDocument(), syncedScene(), info.page, true, tolerance);
  return node?.type === 'text' && !node.locked ? node : null;
}

function startTextSession(start: PointerInfo): ToolSession | null {
  const existing = textLayerAt(start);
  if (existing) {
    startTextEditing(existing, false);
    return null;
  }
  const origin = snapPoint(start.page);
  const parent = parentFrameAt(origin);
  let box: { width: number; height: number } | null = null;
  return {
    move(info) {
      if (!hasDragged(start.screen, info.screen)) return;
      const end = snapPoint(info.page);
      box = { width: Math.abs(end.x - origin.x), height: Math.abs(end.y - origin.y) };
    },
    end(info) {
      const end = snapPoint(info.page);
      const corner = { x: Math.min(origin.x, end.x), y: Math.min(origin.y, end.y) };
      const size = box ?? { width: 1, height: 1 };
      const node = createText(
        placementIn(parent, { ...corner, ...size }),
        box ? 'auto-height' : 'auto-width',
      );
      startTextEditing(node, true, { start: 0, end: 0 });
    },
    cancel() {
      showPreview(null);
    },
  };
}

export const textTool: Tool = {
  hover: () => 'text',
  press: startTextSession,
};
