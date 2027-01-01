// Smart animate: layers with the same name, at the same place in the layer tree, in the
// frame being left and the frame arriving are drawn in between their two looks. Layers
// found in only one of the two frames fade out or in. Instance contents are ordinary
// layers here, so they match the same way.
import type { DxhDocument } from '../../document/documentModel';
import { childIdsOf, subtreeIds } from '../../document/nodes/nodeTree';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import { tweenNode } from './tween';

/** Each layer in a frame by its path: parent path, name, and which same-named sibling. */
function layerPaths(document: DxhDocument, rootId: NodeId): Map<string, NodeId> {
  const paths = new Map<string, NodeId>([['', rootId]]);
  const walk = (parentId: NodeId, parentPath: string) => {
    const seen = new Map<string, number>();
    for (const id of childIdsOf(document, parentId)) {
      const node = document.nodes[id];
      if (!node) continue;
      const count = seen.get(node.name) ?? 0;
      seen.set(node.name, count + 1);
      const path = `${parentPath}/${node.name}#${String(count)}`;
      paths.set(path, id);
      walk(id, path);
    }
  };
  walk(rootId, '');
  return paths;
}

/** Pairs each layer of the arriving frame with its match in the frame being left. */
export function matchLayers(
  document: DxhDocument,
  fromRootId: NodeId,
  toRootId: NodeId,
): Map<NodeId, NodeId> {
  const fromPaths = layerPaths(document, fromRootId);
  const matches = new Map<NodeId, NodeId>();
  for (const [path, toId] of layerPaths(document, toRootId)) {
    const fromId = fromPaths.get(path);
    if (fromId) matches.set(toId, fromId);
  }
  return matches;
}

/** A document holding just one frame's layers, changed by `change`, for drawing. */
function frameDocument(
  document: DxhDocument,
  pageId: string,
  rootId: NodeId,
  change: (node: DxhNode) => DxhNode,
): DxhDocument {
  const nodes: Record<NodeId, DxhNode> = {};
  for (const id of subtreeIds(document, rootId)) {
    const node = document.nodes[id];
    if (node) nodes[id] = change(node);
  }
  const page = { id: pageId, name: '', childIds: [rootId] };
  return { ...document, pages: [page], nodes };
}

export interface SmartAnimateFrame {
  /** The arriving frame with matched layers in between and new layers fading in. */
  readonly arriving: DxhDocument;
  /** What only the frame being left has, fading out, drawn over the arriving frame. */
  readonly leftovers: DxhDocument;
}

export function smartAnimateFrame(
  document: DxhDocument,
  pageId: string,
  pair: { readonly fromId: NodeId; readonly toId: NodeId },
  matches: ReadonlyMap<NodeId, NodeId>,
  p: number,
): SmartAnimateFrame {
  const matchedFrom = new Set(matches.values());
  const arriving = frameDocument(document, pageId, pair.toId, (node) => {
    const from = document.nodes[matches.get(node.id) ?? ''];
    if (!from) return { ...node, opacity: node.opacity * p };
    if (node.id !== pair.toId) return tweenNode(from, node, p);
    const { x, y, width, height, rotation } = node;
    return { ...tweenNode(from, node, p), x, y, width, height, rotation };
  });
  const leftovers = frameDocument(document, pageId, pair.fromId, (node) => {
    if (node.id === pair.fromId) return { ...node, fills: [], strokes: [], effects: [] };
    if (matchedFrom.has(node.id)) return { ...node, visible: false };
    return { ...node, opacity: node.opacity * (1 - p) };
  });
  return { arriving, leftovers };
}
