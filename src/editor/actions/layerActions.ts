// Layer actions shared by shortcuts, the Edit menu and the layers panel: group, ungroup,
// change the order, show or hide, lock or unlock, and rename.
import { createId } from '../../document/createId';
import type { DxhDocument } from '../../document/documentModel';
import {
  groupLayersCommand,
  moveLayersCommand,
  siblingsInOrder,
  ungroupLayersCommand,
} from '../../document/commands/layerCommands';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import { childIdsOf } from '../../document/nodes/nodeTree';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import { currentDocument, runCommand } from '../tools/editorContext';

export type ArrangeMove = 'forward' | 'backward' | 'front' | 'back';

const selectedIds = () => useEditorStore.getState().selectedIds;

export function groupSelection(): void {
  const ids = siblingsInOrder(currentDocument(), selectedIds());
  if (ids.length === 0) return;
  const groupId = createId('node');
  runCommand(groupLayersCommand(ids, groupId));
  useEditorStore.getState().select([groupId]);
}

export function ungroupSelection(): void {
  const document = currentDocument();
  const groups = selectedIds().filter((id) => document.nodes[id]?.type === 'group');
  if (groups.length === 0) return;
  const children = groups.flatMap((id) => {
    const group = document.nodes[id];
    return group?.type === 'group' ? group.childIds : [];
  });
  runCommand(ungroupLayersCommand(groups));
  useEditorStore.getState().select(children);
}

/** Index in the parent's list without the moved layers, or null when nothing would move. */
export function arrangeIndex(
  document: DxhDocument,
  ids: readonly NodeId[],
  move: ArrangeMove,
): number | null {
  const parentId = document.nodes[ids[0] ?? '']?.parentId;
  if (parentId === undefined) return null;
  const siblings = childIdsOf(document, parentId);
  const moving = new Set(ids);
  const rest = siblings.filter((id) => !moving.has(id));
  if (move === 'front') return rest.length;
  if (move === 'back') return 0;
  const positions = ids.map((id) => siblings.indexOf(id));
  if (move === 'forward') {
    const above = siblings.slice(Math.max(...positions) + 1).find((id) => !moving.has(id));
    return above === undefined ? null : rest.indexOf(above) + 1;
  }
  const below = siblings
    .slice(0, Math.min(...positions))
    .reverse()
    .find((id) => !moving.has(id));
  return below === undefined ? null : rest.indexOf(below);
}

export function arrangeSelection(move: ArrangeMove): void {
  const document = currentDocument();
  const ids = siblingsInOrder(document, selectedIds());
  const parentId = document.nodes[ids[0] ?? '']?.parentId;
  const index = arrangeIndex(document, ids, move);
  if (parentId === undefined || index === null) return;
  runCommand(moveLayersCommand(ids, parentId, index));
}

function setFlag(ids: readonly NodeId[], key: 'visible' | 'locked', value: boolean, label: string) {
  const changes: Record<NodeId, Partial<DxhNode>> = {};
  for (const id of ids) changes[id] = { [key]: value };
  if (ids.length > 0) runCommand(updateNodesCommand(label, changes));
}

export function setLayersVisible(ids: readonly NodeId[], visible: boolean): void {
  const { showLayers, hideLayers } = messages.commands;
  setFlag(ids, 'visible', visible, visible ? showLayers : hideLayers);
}

export function setLayersLocked(ids: readonly NodeId[], locked: boolean): void {
  const { lockLayers, unlockLayers } = messages.commands;
  setFlag(ids, 'locked', locked, locked ? lockLayers : unlockLayers);
  if (locked) {
    const { select } = useEditorStore.getState();
    select(selectedIds().filter((id) => !ids.includes(id)));
  }
}

/** Hides the selection if any of it is showing, otherwise shows it all. */
export function toggleSelectionVisible(): void {
  const document = currentDocument();
  const ids = selectedIds();
  setLayersVisible(ids, !ids.some((id) => document.nodes[id]?.visible));
}

export function lockSelection(): void {
  setLayersLocked(selectedIds(), true);
}

export function renameLayer(id: NodeId, name: string): void {
  const trimmed = name.trim();
  const node = currentDocument().nodes[id];
  if (!node || trimmed === '' || trimmed === node.name) return;
  runCommand(updateNodesCommand(messages.commands.renameLayer, { [id]: { name: trimmed } }));
}
