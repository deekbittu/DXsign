// Reads and changes the layer tree: which layers a page or frame contains, in what order.
// Every function returns a new document and leaves the old one untouched.
import type { DxhDocument } from '../documentModel';
import { isContainer, type DxhNode, type NodeId } from './nodeTypes';

export function childIdsOf(document: DxhDocument, parentId: string): readonly NodeId[] {
  const parentNode = document.nodes[parentId];
  if (parentNode) return isContainer(parentNode) ? parentNode.childIds : [];
  return document.pages.find((page) => page.id === parentId)?.childIds ?? [];
}

export function withChildIds(
  document: DxhDocument,
  parentId: string,
  childIds: readonly NodeId[],
): DxhDocument {
  const parentNode = document.nodes[parentId];
  if (parentNode && isContainer(parentNode)) {
    return { ...document, nodes: { ...document.nodes, [parentId]: { ...parentNode, childIds } } };
  }
  return {
    ...document,
    pages: document.pages.map((page) => (page.id === parentId ? { ...page, childIds } : page)),
  };
}

/** The layer and everything inside it, parents before children. */
export function subtreeIds(document: DxhDocument, nodeId: NodeId): NodeId[] {
  const ids = [nodeId];
  for (let index = 0; index < ids.length; index += 1) {
    const node = document.nodes[ids[index] ?? ''];
    if (node && isContainer(node)) ids.push(...node.childIds);
  }
  return ids;
}

export function isAncestor(document: DxhDocument, ancestorId: string, node: DxhNode): boolean {
  let parent = document.nodes[node.parentId];
  while (parent) {
    if (parent.id === ancestorId) return true;
    parent = document.nodes[parent.parentId];
  }
  return false;
}

/** Layers of a page in drawing order: back to front, each frame before its children. */
export function pageNodesInPaintOrder(document: DxhDocument, pageId: string): DxhNode[] {
  const ordered: DxhNode[] = [];
  const visit = (ids: readonly NodeId[]) => {
    for (const id of ids) {
      const node = document.nodes[id];
      if (!node) continue;
      ordered.push(node);
      if (isContainer(node)) visit(node.childIds);
    }
  };
  visit(childIdsOf(document, pageId));
  return ordered;
}
