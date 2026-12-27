// Prepares one layer for export: a copy of the document with a single page holding just
// that layer, placed where it sits on its page (rotation of frames around it included).
// Exporters draw that page, so they never touch the rest of the design.
import { placementFromMatrix } from '../../document/nodes/groupFit';
import type { DxhDocument } from '../../document/documentModel';
import { pageMatrix } from '../../document/geometry/nodeTransform';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';

export const EXPORT_PAGE_ID = 'page_export';

export interface IsolatedLayer {
  readonly document: DxhDocument;
  readonly pageId: string;
  readonly node: DxhNode;
}

export function isolateLayer(document: DxhDocument, nodeId: NodeId): IsolatedLayer | null {
  const original = document.nodes[nodeId];
  if (!original) return null;
  const placement = placementFromMatrix(pageMatrix(document, original), original);
  const node = { ...original, ...placement, parentId: EXPORT_PAGE_ID, visible: true } as DxhNode;
  return {
    document: {
      ...document,
      pages: [{ id: EXPORT_PAGE_ID, name: EXPORT_PAGE_ID, childIds: [nodeId] }],
      nodes: { ...document.nodes, [nodeId]: node },
    },
    pageId: EXPORT_PAGE_ID,
    node,
  };
}
