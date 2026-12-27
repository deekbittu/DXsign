// Pointer input while a text layer is being edited: a press inside it moves the caret, and
// dragging selects text. A press anywhere else ends editing.
import { applyToPoint, invert } from '../../document/geometry/matrix';
import { pageMatrix } from '../../document/geometry/nodeTransform';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import { insideBox } from '../../document/geometry/shapeHitTest';
import { indexAtPoint } from '../../render/text/textCaret';
import { layoutText } from '../../render/text/textLayout';
import type { PointerInfo, ToolSession } from '../tools/toolTypes';
import { finishTextEditing } from './textEditing';
import { useTextEditStore } from './textEditState';

/** Caret index under the pointer, or null when the pointer is outside the edited layer. */
function indexAt(info: PointerInfo, requireInside: boolean): number | null {
  const id = useTextEditStore.getState().original?.id;
  const document = selectVisibleDocument(useDocumentStore.getState());
  const node = id ? document.nodes[id] : undefined;
  if (node?.type !== 'text') return null;
  const local = applyToPoint(invert(pageMatrix(document, node)), info.page);
  if (requireInside && !insideBox(node, local, 0)) return null;
  const layout = layoutText(node);
  return layout ? indexAtPoint(layout, local.x, local.y) : null;
}

/**
 * Handles a press while editing text. Returns `undefined` when the press was outside the
 * edited layer, after ending editing, so the active tool handles it as usual.
 */
export function pressWhileEditingText(info: PointerInfo): ToolSession | null | undefined {
  const anchor = indexAt(info, true);
  if (anchor === null) {
    finishTextEditing();
    return undefined;
  }
  const store = useTextEditStore.getState();
  const start = info.shiftKey ? store.selection.start : anchor;
  store.select({ start: Math.min(start, anchor), end: Math.max(start, anchor) });
  return {
    move(next) {
      const index = indexAt(next, false);
      if (index === null) return;
      useTextEditStore
        .getState()
        .select({ start: Math.min(start, index), end: Math.max(start, index) });
    },
    end() {
      // The selection is already set; the hidden field picks it up and keeps focus.
    },
    cancel() {
      // Nothing to undo: moving the caret changes no layer.
    },
  };
}
