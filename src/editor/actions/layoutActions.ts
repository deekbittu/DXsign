// Layout actions shared by shortcuts and the properties panel: align, distribute, and
// turning Auto Layout on (on a frame, or by wrapping the selection) or off.
import { createId } from '../../document/createId';
import { siblingsInOrder } from '../../document/commands/layerCommands';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import {
  alignChanges,
  distributeChanges,
  type AlignEdge,
  type DistributeAxis,
} from '../../document/layout/align';
import {
  addAutoLayoutCommand,
  removeAutoLayoutCommand,
  wrapInAutoLayoutCommand,
} from '../../document/layout/autoLayoutCommands';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import { currentDocument, runCommand } from '../tools/editorContext';

const selectedIds = () => useEditorStore.getState().selectedIds;

export function alignSelection(edge: AlignEdge): void {
  const changes = alignChanges(currentDocument(), selectedIds(), edge);
  if (Object.keys(changes).length > 0)
    runCommand(updateNodesCommand(messages.commands.align, changes));
}

export function distributeSelection(axis: DistributeAxis): void {
  const changes = distributeChanges(currentDocument(), selectedIds(), axis);
  if (Object.keys(changes).length > 0)
    runCommand(updateNodesCommand(messages.commands.distribute, changes));
}

/** One frame without Auto Layout gets it; anything else is wrapped in a new Auto Layout frame. */
export function addAutoLayout(): void {
  const document = currentDocument();
  const ids = selectedIds();
  const only = ids.length === 1 ? document.nodes[ids[0] ?? ''] : undefined;
  if (only?.type === 'frame' && !only.autoLayout) {
    runCommand(addAutoLayoutCommand(only.id));
    return;
  }
  const members = siblingsInOrder(document, ids);
  if (members.length === 0) return;
  const frameId = createId('node');
  runCommand(wrapInAutoLayoutCommand(members, frameId));
  useEditorStore.getState().select([frameId]);
}

export function removeAutoLayout(frameId: string): void {
  runCommand(removeAutoLayoutCommand(frameId));
}
