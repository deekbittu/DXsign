// Command that changes properties of existing layers (position, size, fills, ...).
// Groups around the changed layers are refitted, and resized groups scale their children.
// Text layers are measured again so auto-sized boxes fit their text.
// Undo restores every layer it touched exactly.
import type { DxhDocument } from '../documentModel';
import type { DxhNode, NodeId } from '../nodes/nodeTypes';
import { syncGroups } from '../nodes/groupFit';
import { fitTextNode } from '../nodes/textFit';
import type { Command } from './command';
import { editCommand } from './editCommand';

export type NodeChanges = Readonly<Record<NodeId, Partial<DxhNode>>>;

function applyChanges(document: DxhDocument, changes: NodeChanges): DxhDocument {
  const nodes = { ...document.nodes };
  for (const [id, change] of Object.entries(changes)) {
    const node = nodes[id];
    if (!node) continue;
    const next = { ...node, ...change } as DxhNode;
    nodes[id] = next.type === 'text' ? fitTextNode(next, change) : next;
  }
  return { ...document, nodes };
}

/** Applies changes to a document without making a command, for live previews while dragging. */
export function previewNodeChanges(document: DxhDocument, changes: NodeChanges): DxhDocument {
  return syncGroups(document, applyChanges(document, changes), Object.keys(changes));
}

export function updateNodesCommand(label: string, changes: NodeChanges): Command {
  return editCommand(label, (document) => previewNodeChanges(document, changes));
}
