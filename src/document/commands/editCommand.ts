// A command made from a plain edit function. It runs the edit, remembers only what the edit
// changed (layers, pages, assets, styles, variables), and undo puts exactly those back. Use it for changes
// that touch many places at once, such as grouping, moving layers between parents,
// pasting or deleting a page. The edit must give the same result every time it runs on
// the same document, so new IDs are made before the command is created.
import type { DxhAsset, DxhDocument, DxhPage } from '../documentModel';
import type { DxhNode, NodeId } from '../nodes/nodeTypes';
import { settleDocument } from '../settleDocument';
import type { Command } from './command';

export type DocumentEdit = (document: DxhDocument) => DxhDocument;

interface Changes {
  /** Each changed layer's value before the edit; undefined for layers the edit added. */
  readonly nodes: ReadonlyMap<NodeId, DxhNode | undefined>;
  readonly pages: readonly DxhPage[] | null;
  readonly assets: Readonly<Record<string, DxhAsset>> | null;
  readonly styles: DxhDocument['styles'] | null;
  readonly variables: DxhDocument['variables'] | null;
}

function changedNodes(before: DxhDocument, after: DxhDocument): Map<NodeId, DxhNode | undefined> {
  const changed = new Map<NodeId, DxhNode | undefined>();
  if (before.nodes === after.nodes) return changed;
  for (const [id, node] of Object.entries(after.nodes)) {
    if (before.nodes[id] !== node) changed.set(id, before.nodes[id]);
  }
  for (const [id, node] of Object.entries(before.nodes)) {
    if (!(id in after.nodes)) changed.set(id, node);
  }
  return changed;
}

export function diffDocuments(before: DxhDocument, after: DxhDocument): Changes {
  return {
    nodes: changedNodes(before, after),
    pages: before.pages === after.pages ? null : before.pages,
    assets: before.assets === after.assets ? null : before.assets,
    styles: before.styles === after.styles ? null : before.styles,
    variables: before.variables === after.variables ? null : before.variables,
  };
}

export function restoreChanges(document: DxhDocument, changes: Changes): DxhDocument {
  let next = document;
  if (changes.nodes.size > 0) {
    const nodes = { ...document.nodes };
    for (const [id, node] of changes.nodes) {
      if (node) nodes[id] = node;
      else Reflect.deleteProperty(nodes, id);
    }
    next = { ...next, nodes };
  }
  if (changes.pages) next = { ...next, pages: changes.pages };
  if (changes.assets) next = { ...next, assets: changes.assets };
  if (changes.styles) next = { ...next, styles: changes.styles };
  if (changes.variables) next = { ...next, variables: changes.variables };
  return next;
}

export function editCommand(label: string, edit: DocumentEdit): Command {
  let changes: Changes | null = null;
  return {
    label,
    do: (document) => {
      const after = settleDocument(document, edit(document));
      changes = diffDocuments(document, after);
      return after;
    },
    undo: (document) => (changes ? restoreChanges(document, changes) : document),
  };
}
