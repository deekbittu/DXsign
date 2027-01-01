// Commands on the selection used by keyboard shortcuts: select all, delete and nudge.
import { deleteNodesCommand } from '../../document/commands/deleteNodes';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import { childIdsOf, subtreeIds } from '../../document/nodes/nodeTree';
import { countLinksTo } from '../../prototype/model/reactionCleanup';
import { showInfoToast } from '../../ui/feedback/problems';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import { currentDocument, currentPageId, runCommand } from '../tools/editorContext';

/** Arrow keys move 1 pixel; with Shift, 10. */
export const NUDGE_SMALL = 1;
export const NUDGE_LARGE = 10;

/** Selects every layer at the level of the current selection (the page by default). */
export function selectAll(): void {
  const document = currentDocument();
  const [first] = useEditorStore.getState().selectedIds;
  const parentId = (first && document.nodes[first]?.parentId) ?? currentPageId();
  const ids = childIdsOf(document, parentId).filter(
    (id) => !document.nodes[id]?.locked && document.nodes[id]?.visible,
  );
  useEditorStore.getState().select(ids);
}

export function deleteSelection(): void {
  const { selectedIds, select } = useEditorStore.getState();
  if (selectedIds.length === 0) return;
  const document = currentDocument();
  const deleted = new Set(selectedIds.flatMap((id) => subtreeIds(document, id)));
  const linkCount = countLinksTo(document, deleted);
  runCommand(deleteNodesCommand(selectedIds));
  select([]);
  if (linkCount > 0) showInfoToast(messages.prototype.linksRemoved(linkCount));
}

export function nudgeSelection(deltaX: number, deltaY: number): void {
  const document = currentDocument();
  const changes: Record<NodeId, { x: number; y: number }> = {};
  for (const id of useEditorStore.getState().selectedIds) {
    const node = document.nodes[id];
    if (node && !node.locked) changes[id] = { x: node.x + deltaX, y: node.y + deltaY };
  }
  if (Object.keys(changes).length > 0)
    runCommand(updateNodesCommand(messages.commands.moveLayers, changes));
}
