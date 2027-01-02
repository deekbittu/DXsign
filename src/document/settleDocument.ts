// Everything that follows from an edit, in order: style and variable values are copied
// into linked layers, instances are rebuilt from their components, constraints and Auto
// Layout place layers, board elements fit their text and connectors follow, then
// prototype links to deleted layers are dropped. Every command (through editCommand) and
// every live preview runs this, so no command has to think about any of it, and running
// it twice is harmless.
import { syncInstances } from './components/instanceSync';
import type { DxhDocument } from './documentModel';
import { settleLayout } from './layout/settleLayout';
import { syncLibrary } from './library/syncLibrary';
import type { NodeId } from './nodes/nodeTypes';
import { dropBrokenLinks } from '../prototype/model/reactionCleanup';
import { settleBoard } from '../whiteboard/settleBoard';

/** IDs of layers that differ between two documents (added, changed or removed). */
export function changedNodeIds(before: DxhDocument, after: DxhDocument): NodeId[] {
  if (before.nodes === after.nodes) return [];
  const ids = Object.keys(after.nodes).filter((id) => before.nodes[id] !== after.nodes[id]);
  for (const id of Object.keys(before.nodes)) if (!(id in after.nodes)) ids.push(id);
  return ids;
}

/** `ids` plus whatever a step changed between `from` and `to`. */
function grow(ids: readonly NodeId[], from: DxhDocument, to: DxhDocument): readonly NodeId[] {
  if (from.nodes === to.nodes) return ids;
  return [...new Set([...ids, ...changedNodeIds(from, to)])];
}

export function settleDocument(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[] = changedNodeIds(before, after),
): DxhDocument {
  const linked = syncLibrary(before, after, ids);
  const linkedIds = grow(ids, after, linked);
  const synced = syncInstances(before, linked, linkedIds);
  const syncedIds = grow(linkedIds, linked, synced);
  const laidOut = settleLayout(before, synced, syncedIds);
  const fitted = settleBoard(before, laidOut, grow(syncedIds, synced, laidOut));
  return dropBrokenLinks(fitted, syncedIds);
}
