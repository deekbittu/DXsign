// Small helpers for components and instances: mirrored layer IDs, finding the component
// or instance a layer belongs to, and the fields an instance may change.
import type { DxhDocument } from '../documentModel';
import type { DxhNode, FrameNode, NodeId } from '../nodes/nodeTypes';

/** Fields an instance's layers can change without breaking the link to the component. */
export const OVERRIDABLE_FIELDS = [
  'visible',
  'opacity',
  'blendMode',
  'fills',
  'strokes',
  'effects',
  'cornerRadius',
  'characters',
  'fontFamily',
  'fontWeight',
  'italic',
  'fontSize',
  'lineHeight',
  'letterSpacing',
  'textAlign',
  'styleIds',
  'bindings',
] as const;

/** Fields the instance's own frame takes from the component (unless overridden). */
export const ROOT_FIELDS = [
  ...OVERRIDABLE_FIELDS.filter((field) => field !== 'visible'),
  'clipContent',
  'autoLayout',
  'layoutGrids',
] as const;

const NODE_PREFIX = 'node_';

/** The ID of the layer in `instanceId` that mirrors component layer `sourceId`. */
export function mirrorId(instanceId: NodeId, sourceId: NodeId): NodeId {
  return `${instanceId}-${sourceId.startsWith(NODE_PREFIX) ? sourceId.slice(NODE_PREFIX.length) : sourceId}`;
}

export function isComponent(node: DxhNode | undefined): node is FrameNode {
  return node?.type === 'frame' && node.component !== undefined;
}

export function isInstance(node: DxhNode | undefined): node is FrameNode {
  return node?.type === 'frame' && node.instance !== undefined;
}

/** The nearest ancestor (or the layer itself) that passes `test`. */
export function closest(
  document: DxhDocument,
  id: NodeId,
  test: (node: DxhNode) => boolean,
): DxhNode | undefined {
  for (let node = document.nodes[id]; node; node = document.nodes[node.parentId]) {
    if (test(node)) return node;
  }
  return undefined;
}

/** All layers inside `root` (not root itself), parents before children. */
export function descendants(document: DxhDocument, root: DxhNode): DxhNode[] {
  const result: DxhNode[] = [];
  const visit = (node: DxhNode) => {
    if (node.type !== 'frame' && node.type !== 'group') return;
    for (const id of node.childIds) {
      const child = document.nodes[id];
      if (!child) continue;
      result.push(child);
      visit(child);
    }
  };
  visit(root);
  return result;
}

export function pickFields(node: DxhNode, fields: readonly string[]): Record<string, unknown> {
  const source = node as unknown as Record<string, unknown>;
  const picked: Record<string, unknown> = {};
  for (const field of fields) if (field in source) picked[field] = source[field];
  return picked;
}
