// Dragging on empty canvas draws a selection rectangle. Layers it touches are selected;
// with Shift they are added to the existing selection.
import { rectFromPoints } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../editorStore';
import { hitTestRect } from '../selection/hitTest';
import { currentDocument, syncedScene } from './editorContext';
import { hasDragged, type PointerInfo, type ToolSession } from './toolTypes';

export function startMarqueeSession(
  start: PointerInfo,
  keptSelection: readonly NodeId[],
): ToolSession {
  const editor = () => useEditorStore.getState();
  return {
    move(info) {
      if (!hasDragged(start.screen, info.screen)) return;
      const marquee = rectFromPoints([start.page, info.page]);
      const hits = hitTestRect(currentDocument(), syncedScene(), marquee);
      editor().setMarquee(marquee);
      editor().select([...new Set([...keptSelection, ...hits])]);
    },
    end() {
      editor().setMarquee(null);
    },
    cancel() {
      editor().setMarquee(null);
      editor().select(keptSelection);
    },
  };
}
