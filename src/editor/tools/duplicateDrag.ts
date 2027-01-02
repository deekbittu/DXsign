// Alt+drag duplicates: the originals stay, and copies follow the pointer. The copies get
// their IDs once, when the drag starts, so the live preview and the final step (and its
// redo) make the very same layers.
import { createId } from '../../document/createId';
import type { DxhDocument } from '../../document/documentModel';
import { editCommand } from '../../document/commands/editCommand';
import { settleDocument } from '../../document/settleDocument';
import type { Point } from '../../document/geometry/matrix';
import { fitGroupsFrom } from '../../document/nodes/groupFit';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { copyLayers, pasteLayers } from '../clipboard/clipboardData';
import { useEditorStore } from '../editorStore';
import { runCommand } from './editorContext';

export interface DuplicateDrag {
  /** The document with the copies moved by `delta` (page coordinates). */
  preview(document: DxhDocument, delta: Point): DxhDocument;
  /** Adds the copies as one step and selects them. */
  finish(delta: Point): void;
}

export function startDuplicateDrag(
  document: DxhDocument,
  ids: readonly NodeId[],
): DuplicateDrag | null {
  const data = copyLayers(document, ids);
  if (!data) return null;
  const count = data.layers.reduce((total, layer) => total + layer.nodes.length, 0);
  const newIds = Array.from({ length: count }, () => createId('node'));
  let rootIds: NodeId[] = [];
  const paste = (source: DxhDocument, delta: Point): DxhDocument => {
    let next = 0;
    const target = { parentId: data.sourceParentId, offset: delta };
    const result = pasteLayers(source, data, target, () => newIds[next++] ?? createId('node'));
    rootIds = result.rootIds;
    return fitGroupsFrom(result.document, data.sourceParentId);
  };
  return {
    preview: (source, delta) => settleDocument(source, paste(source, delta)),
    finish(delta) {
      runCommand(editCommand(messages.commands.duplicateByDrag, (source) => paste(source, delta)));
      useEditorStore.getState().select(rootIds);
    },
  };
}
