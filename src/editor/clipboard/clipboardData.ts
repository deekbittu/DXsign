// What copy puts on the clipboard, and how paste turns it back into layers. The data is
// plain JSON text, so it also survives a trip through the system clipboard between two
// DXH Studio windows. Pasted layers get new IDs; images they use come along.
import { withCopiedEnds } from '../../whiteboard/clipboard/boardClipboard';
import type { DxhAsset, DxhDocument } from '../../document/documentModel';
import { invert, multiply, type Matrix } from '../../document/geometry/matrix';
import { pageMatrix } from '../../document/geometry/nodeTransform';
import { placementFromMatrix } from '../../document/nodes/groupFit';
import { childIdsOf, subtreeIds, withChildIds } from '../../document/nodes/nodeTree';
import { isContainer, type DxhNode, type NodeId } from '../../document/nodes/nodeTypes';

const CLIPBOARD_KIND = 'dxh-studio-layers';
const CLIPBOARD_VERSION = 1;

export interface ClipboardLayer {
  /** The layer's matrix on the page it was copied from. */
  readonly pageMatrix: Matrix;
  /** The layer, then everything inside it, parents before children. */
  readonly nodes: readonly DxhNode[];
}

export interface ClipboardData {
  readonly kind: typeof CLIPBOARD_KIND;
  readonly version: typeof CLIPBOARD_VERSION;
  /** Where the layers came from, so paste can put copies next to the originals. */
  readonly sourceParentId: string;
  readonly layers: readonly ClipboardLayer[];
  readonly assets: readonly DxhAsset[];
}

function assetIdsOf(nodes: readonly DxhNode[]): Set<string> {
  const ids = new Set<string>();
  for (const node of nodes) {
    for (const fill of node.fills) if (fill.type === 'image') ids.add(fill.assetId);
  }
  return ids;
}

/** Copies the layers (in their back-to-front order), with everything inside them. */
export function copyLayers(document: DxhDocument, ids: readonly NodeId[]): ClipboardData | null {
  const first = document.nodes[ids[0] ?? ''];
  if (!first) return null;
  const wanted = new Set(ids);
  const ordered = childIdsOf(document, first.parentId).filter((id) => wanted.has(id));
  const layers = ordered.flatMap((id) => {
    const node = document.nodes[id];
    if (!node) return [];
    const nodes = subtreeIds(document, id).flatMap((subId) => document.nodes[subId] ?? []);
    return [{ pageMatrix: pageMatrix(document, node), nodes }];
  });
  const assetIds = assetIdsOf(layers.flatMap((layer) => layer.nodes));
  const assets = [...assetIds].flatMap((id) => document.assets[id] ?? []);
  return {
    kind: CLIPBOARD_KIND,
    version: CLIPBOARD_VERSION,
    sourceParentId: first.parentId,
    layers,
    assets,
  };
}

export function serializeClipboard(data: ClipboardData): string {
  return JSON.stringify(data);
}

/** The clipboard data in this text, or null if the text is something else. */
export function parseClipboard(text: string): ClipboardData | null {
  try {
    const parsed = JSON.parse(text) as Partial<ClipboardData> | null;
    const valid =
      parsed?.kind === CLIPBOARD_KIND &&
      parsed.version === CLIPBOARD_VERSION &&
      Array.isArray(parsed.layers) &&
      Array.isArray(parsed.assets);
    return valid ? (parsed as ClipboardData) : null;
  } catch {
    return null;
  }
}

export interface PasteTarget {
  readonly parentId: string;
  /** Moves the copies by this much on the page, such as 10, 10 for Duplicate. */
  readonly offset: { readonly x: number; readonly y: number };
}

function cloneLayer(layer: ClipboardLayer, newId: (oldId: NodeId) => NodeId): DxhNode[] {
  return layer.nodes.map((node) => {
    const clone = withCopiedEnds(
      { ...node, id: newId(node.id), parentId: newId(node.parentId) },
      newId,
    );
    return isContainer(node) ? { ...clone, childIds: node.childIds.map(newId) } : clone;
  });
}

function placeRoot(
  document: DxhDocument,
  root: DxhNode,
  layer: ClipboardLayer,
  target: PasteTarget,
) {
  const parent = document.nodes[target.parentId];
  const shifted = multiply([1, 0, 0, 1, target.offset.x, target.offset.y], layer.pageMatrix);
  const local = parent ? multiply(invert(pageMatrix(document, parent)), shifted) : shifted;
  return { ...root, parentId: target.parentId, ...placementFromMatrix(local, root) };
}

/**
 * Adds copies of the clipboard layers on top of the target's layers. `createNodeId` makes
 * the new IDs. Returns the new document and the IDs of the pasted top-level layers.
 */
export function pasteLayers(
  document: DxhDocument,
  data: ClipboardData,
  target: PasteTarget,
  createNodeId: () => NodeId,
): { document: DxhDocument; rootIds: NodeId[] } {
  const idMap = new Map<NodeId, NodeId>();
  const newId = (oldId: NodeId) => idMap.get(oldId) ?? oldId;
  for (const layer of data.layers)
    for (const node of layer.nodes) idMap.set(node.id, createNodeId());
  const nodes = { ...document.nodes };
  const rootIds: NodeId[] = [];
  for (const layer of data.layers) {
    const [root, ...rest] = cloneLayer(layer, newId);
    if (!root) continue;
    nodes[root.id] = placeRoot(document, root, layer, target);
    for (const node of rest) nodes[node.id] = node;
    rootIds.push(root.id);
  }
  const assets = { ...document.assets };
  for (const asset of data.assets) assets[asset.id] ??= asset;
  const withNodes = { ...document, nodes, assets };
  const childIds = [...childIdsOf(document, target.parentId), ...rootIds];
  return { document: withChildIds(withNodes, target.parentId, childIds), rootIds };
}
