// Copying between boards and designs. Board elements pasted into a design become plain
// layers: a sticky note stays a colored frame with text, a connector a group of lines,
// but without the board settings that make them behave as board elements. Layers pasted
// into a board stay as they are. Connectors copied with the layers they join are
// re-joined to the copies.
import type { ClipboardData } from '../../editor/clipboard/clipboardData';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import type { ConnectorEnd } from '../model/boardTypes';

/** Settings that make a layer behave as a board element. */
const BOARD_KEYS: ReadonlySet<string> = new Set([
  'sticky',
  'boardShape',
  'connector',
  'section',
  'stamp',
  'ink',
  'boardTable',
  'tableCell',
  'votes',
]);

function plainLayer(node: DxhNode): DxhNode {
  if (!Object.keys(node).some((key) => BOARD_KEYS.has(key))) return node;
  // Dropping only optional board settings leaves a valid layer of the same type.
  return Object.fromEntries(
    Object.entries(node).filter(([key]) => !BOARD_KEYS.has(key)),
  ) as unknown as DxhNode;
}

/** The clipboard with every board setting taken off, for pasting into a design. */
export function asPlainLayers(data: ClipboardData): ClipboardData {
  return {
    ...data,
    layers: data.layers.map((layer) => ({ ...layer, nodes: layer.nodes.map(plainLayer) })),
  };
}

function remappedEnd(end: ConnectorEnd, newId: (oldId: NodeId) => NodeId): ConnectorEnd {
  return 'nodeId' in end ? { ...end, nodeId: newId(end.nodeId) } : end;
}

/** A pasted copy of a connector joined to the copies of its layers, where they were copied. */
export function withCopiedEnds(node: DxhNode, newId: (oldId: NodeId) => NodeId): DxhNode {
  if (node.type !== 'group' || !node.connector) return node;
  const { start, end } = node.connector;
  return {
    ...node,
    connector: {
      ...node.connector,
      start: remappedEnd(start, newId),
      end: remappedEnd(end, newId),
    },
  };
}
