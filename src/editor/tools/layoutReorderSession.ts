// Dragging layers inside an Auto Layout frame reorders them instead of moving them freely:
// the layers go to the place nearest the pointer, the other children make room live, and
// the drop is saved as one "Reorder in Auto Layout" step.
import { editCommand } from '../../document/commands/editCommand';
import { moveLayers } from '../../document/commands/layerCommands';
import type { DxhDocument } from '../../document/documentModel';
import { applyToPoint, invert, type Point } from '../../document/geometry/matrix';
import { pageMatrix } from '../../document/geometry/nodeTransform';
import { settleLayout } from '../../document/layout/settleLayout';
import type { FrameNode, NodeId } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { currentDocument, runCommand, showPreview } from './editorContext';
import { hasDragged, type PointerInfo, type ToolSession } from './toolTypes';

const HALF = 0.5;

/** The Auto Layout frame holding all these layers, if they share one. */
export function sharedAutoLayoutParent(
  document: DxhDocument,
  ids: readonly NodeId[],
): FrameNode | null {
  const parents = new Set(ids.map((id) => document.nodes[id]?.parentId));
  if (parents.size !== 1) return null;
  const [parentId] = parents;
  const parent = parentId ? document.nodes[parentId] : undefined;
  return parent?.type === 'frame' && parent.autoLayout ? parent : null;
}

/** Index among the children that stay, where the moving layers should go. */
function dropIndex(
  document: DxhDocument,
  frame: FrameNode,
  staying: readonly NodeId[],
  local: Point,
): number {
  const horizontal = frame.autoLayout?.direction === 'horizontal';
  let best = staying.length;
  let bestDistance = Number.POSITIVE_INFINITY;
  staying.forEach((id, index) => {
    const node = document.nodes[id];
    if (!node) return;
    const center = { x: node.x + node.width * HALF, y: node.y + node.height * HALF };
    const distance = Math.hypot(local.x - center.x, local.y - center.y);
    if (distance >= bestDistance) return;
    bestDistance = distance;
    const after = horizontal ? local.x > center.x : local.y > center.y;
    best = after ? index + 1 : index;
  });
  return best;
}

export function startLayoutReorderSession(
  ids: readonly NodeId[],
  frame: FrameNode,
  start: PointerInfo,
): ToolSession {
  const document = currentDocument();
  const pageToFrame = invert(pageMatrix(document, frame));
  const staying = frame.childIds.filter((id) => !ids.includes(id));
  const startIndex = frame.childIds.findIndex((id) => ids.includes(id));
  let index: number | null = null;
  const reorder = (doc: DxhDocument, at: number) => moveLayers(doc, ids, frame.id, at);

  return {
    move(info) {
      if (index === null && !hasDragged(start.screen, info.screen)) return;
      index = dropIndex(document, frame, staying, applyToPoint(pageToFrame, info.page));
      showPreview(settleLayout(document, reorder(document, index)));
    },
    end() {
      if (index === null || index === startIndex) {
        showPreview(null);
        return;
      }
      const at = index;
      runCommand(editCommand(messages.commands.reorderInLayout, (doc) => reorder(doc, at)));
    },
    cancel() {
      showPreview(null);
    },
  };
}
