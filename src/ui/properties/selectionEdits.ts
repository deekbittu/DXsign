// How the properties panel reads and changes the selected layers. A typed value is one
// undo step. While a color is being dragged, the canvas shows each change live and one
// undo step is recorded once the dragging pauses, so undo never steps through every tiny
// move.
import { useMemo } from 'react';
import {
  updateNodesCommand,
  previewNodeChanges,
  type NodeChanges,
} from '../../document/commands/updateNodes';
import type { Command } from '../../document/commands/command';
import type { DxhDocument } from '../../document/documentModel';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../../editor/editorStore';
import { currentDocument, runCommand, showPreview } from '../../editor/tools/editorContext';

/** Pause after the last live change before it becomes an undo step. */
export const LIVE_COMMIT_DELAY_MS = 400;

export type NodeChange = (node: DxhNode) => Partial<DxhNode> | null;

interface PendingChange {
  readonly label: string;
  readonly change: NodeChange;
  readonly timer: ReturnType<typeof setTimeout>;
}

let pending: PendingChange | null = null;

/** The selected layers as the canvas shows them, live changes included. */
export function useSelectedNodes(): readonly DxhNode[] {
  const document = useDocumentStore(selectVisibleDocument);
  const ids = useEditorStore((state) => state.selectedIds);
  return useMemo(() => ids.flatMap((id) => document.nodes[id] ?? []), [document, ids]);
}

function changesFor(
  document: DxhDocument,
  ids: readonly NodeId[],
  change: NodeChange,
): NodeChanges {
  const changes: Record<NodeId, Partial<DxhNode>> = {};
  for (const id of ids) {
    const node = document.nodes[id];
    const next = node ? change(node) : null;
    if (next) changes[id] = next;
  }
  return changes;
}

function selectedChanges(change: NodeChange): NodeChanges {
  return changesFor(currentDocument(), useEditorStore.getState().selectedIds, change);
}

/** Turns a live change in progress into its undo step now. */
export function flushLiveChange(): void {
  if (!pending) return;
  const { label, change, timer } = pending;
  pending = null;
  clearTimeout(timer);
  const changes = selectedChanges(change);
  if (Object.keys(changes).length > 0) runCommand(updateNodesCommand(label, changes));
  else showPreview(null);
}

/** Changes every selected layer as one undo step. */
export function commitChange(label: string, change: NodeChange): void {
  flushLiveChange();
  const changes = selectedChanges(change);
  if (Object.keys(changes).length > 0) runCommand(updateNodesCommand(label, changes));
}

/** A command that changes every selected layer, or null when nothing would change. */
export function selectedChangesCommand(label: string, change: NodeChange): Command | null {
  const changes = selectedChanges(change);
  return Object.keys(changes).length > 0 ? updateNodesCommand(label, changes) : null;
}

/** Runs a prepared command (for example adding an image and using it) as one undo step. */
export function commitCommand(command: Command): void {
  flushLiveChange();
  runCommand(command);
}

/** Shows a change on the canvas now and records it once changes pause. */
export function previewChange(label: string, change: NodeChange): void {
  if (pending) clearTimeout(pending.timer);
  const timer = setTimeout(flushLiveChange, LIVE_COMMIT_DELAY_MS);
  pending = { label, change, timer };
  showPreview(previewNodeChanges(currentDocument(), selectedChanges(change)));
}

/** The shared value of a field across layers, or null when they differ. */
export function sharedValue<Node extends DxhNode, Value>(
  nodes: readonly Node[],
  read: (node: Node) => Value,
): Value | null {
  const [first, ...rest] = nodes;
  if (!first) return null;
  const value = read(first);
  return rest.every((node) => read(node) === value) ? value : null;
}
