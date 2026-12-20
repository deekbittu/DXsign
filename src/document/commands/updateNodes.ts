// Command that changes properties of existing layers (position, size, fills, ...).
// It remembers each layer's previous values so undo restores them exactly.
import type { DxhDocument } from '../documentModel';
import type { DxhNode, NodeId } from '../nodes/nodeTypes';
import type { Command } from './command';

export type NodeChanges = Readonly<Record<NodeId, Partial<DxhNode>>>;

function applyChanges(document: DxhDocument, changes: NodeChanges): DxhDocument {
  const nodes = { ...document.nodes };
  for (const [id, change] of Object.entries(changes)) {
    const node = nodes[id];
    if (node) nodes[id] = { ...node, ...change } as DxhNode;
  }
  return { ...document, nodes };
}

function previousValues(document: DxhDocument, changes: NodeChanges): NodeChanges {
  const previous: Record<NodeId, Partial<DxhNode>> = {};
  for (const [id, change] of Object.entries(changes)) {
    const node = document.nodes[id];
    if (!node) continue;
    const before: Record<string, unknown> = {};
    for (const key of Object.keys(change)) before[key] = node[key as keyof DxhNode];
    previous[id] = before;
  }
  return previous;
}

/** Applies changes to a document without making a command, for live previews while dragging. */
export function previewNodeChanges(document: DxhDocument, changes: NodeChanges): DxhDocument {
  return applyChanges(document, changes);
}

export function updateNodesCommand(label: string, changes: NodeChanges): Command {
  let undoChanges: NodeChanges = {};
  return {
    label,
    do: (document) => {
      undoChanges = previousValues(document, changes);
      return applyChanges(document, changes);
    },
    undo: (document) => applyChanges(document, undoChanges),
  };
}
