// Version 1 to 2: layers gained position, size, rotation, visibility, fills and (for
// frames) child lists and layout grids. Version 1 files could only hold placeholder
// layers, so each becomes a frame or rectangle at the origin with default values.
import {
  DEFAULT_FRAME_COLOR,
  DEFAULT_SHAPE_COLOR,
  solidPaint,
} from '../../document/nodes/createNode';
import type { Migration } from './migrations';

const DEFAULT_SIZE = 100;

type LooseNode = Record<string, unknown>;

/** Child ids of every parent, found in one pass so large files migrate quickly. */
function childIdsByParent(nodes: Record<string, LooseNode>): Map<string, string[]> {
  const children = new Map<string, string[]>();
  for (const node of Object.values(nodes)) {
    const parentId = String(node.parentId);
    const list = children.get(parentId) ?? [];
    list.push(String(node.id));
    children.set(parentId, list);
  }
  return children;
}

function upgradeNode(node: LooseNode, children: Map<string, string[]>): LooseNode {
  const isFrame = node.type === 'frame';
  const base = {
    id: node.id,
    type: isFrame ? 'frame' : 'rectangle',
    name: node.name,
    parentId: node.parentId,
    x: 0,
    y: 0,
    width: DEFAULT_SIZE,
    height: DEFAULT_SIZE,
    rotation: 0,
    visible: true,
    locked: false,
    opacity: 1,
    fills: [solidPaint(isFrame ? DEFAULT_FRAME_COLOR : DEFAULT_SHAPE_COLOR)],
    cornerRadius: 0,
  };
  if (!isFrame) return base;
  const childIds = children.get(String(node.id)) ?? [];
  return { ...base, clipContent: true, childIds, layoutGrids: [] };
}

export const migrateV1ToV2: Migration = (document) => {
  const nodes = (document.nodes ?? {}) as Record<string, LooseNode>;
  const children = childIdsByParent(nodes);
  const upgraded: Record<string, LooseNode> = {};
  for (const [key, node] of Object.entries(nodes)) upgraded[key] = upgradeNode(node, children);
  return { ...document, nodes: upgraded };
};
