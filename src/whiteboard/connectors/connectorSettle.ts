// Keeps connectors attached. After every change, each connector whose own data, or one of
// whose attached layers (or the frames around them), changed is rebuilt from its ends.
// An end whose layer was deleted stays where it was, as a free point. Dragging a connector
// by hand moves its free ends; attached ends stay on their layers.
import type { DxhDocument } from '../../document/documentModel';
import { applyToPoint, invert, type Point } from '../../document/geometry/matrix';
import { parentPageMatrix } from '../../document/geometry/nodeTransform';
import type { DxhNode, GroupNode, NodeId } from '../../document/nodes/nodeTypes';
import type { ConnectorEnd, ConnectorInfo } from '../model/boardTypes';
import { connectorParts } from './connectorParts';
import { resolveEnd, routePath } from './connectorRouting';

type Connector = GroupNode & { readonly connector: ConnectorInfo };

function isConnector(node: DxhNode | undefined): node is Connector {
  return node?.type === 'group' && node.connector !== undefined;
}

/** Whether `id` or any layer around it is in `changed`. */
function touches(document: DxhDocument, id: NodeId, changed: ReadonlySet<NodeId>): boolean {
  for (let node = document.nodes[id]; node; node = document.nodes[node.parentId]) {
    if (changed.has(node.id)) return true;
  }
  return false;
}

function endNodeId(end: ConnectorEnd): NodeId | null {
  return 'nodeId' in end ? end.nodeId : null;
}

function needsRebuild(document: DxhDocument, connector: Connector, changed: ReadonlySet<NodeId>) {
  if (changed.has(connector.id) || connector.childIds.length === 0) return true;
  if (connector.childIds.some((id) => changed.has(id))) return true;
  return [connector.connector.start, connector.connector.end].some((end) => {
    const id = endNodeId(end);
    return id !== null && (changed.has(id) || touches(document, id, changed));
  });
}

/** An end whose layer is gone becomes a free point where it was drawn before. */
function keptEnd(
  before: DxhDocument,
  after: DxhDocument,
  end: ConnectorEnd,
  other: ConnectorEnd,
): ConnectorEnd {
  if (!('nodeId' in end) || after.nodes[end.nodeId]) return end;
  const anchor = resolveEnd(before, end, other);
  return { x: anchor.point.x, y: anchor.point.y };
}

function shifted(end: ConnectorEnd, delta: Point): ConnectorEnd {
  return 'nodeId' in end ? end : { x: end.x + delta.x, y: end.y + delta.y };
}

function endTouched(document: DxhDocument, end: ConnectorEnd, changed: ReadonlySet<NodeId>) {
  const id = endNodeId(end);
  return id !== null && touches(document, id, changed);
}

/** The connector rebuilt from `info`, placed in its parent's coordinates. */
function build(after: DxhDocument, connector: Connector, info: ConnectorInfo) {
  const start = resolveEnd(after, info.start, info.end);
  const end = resolveEnd(after, info.end, info.start);
  const built = connectorParts(connector, info, routePath(start, end, info.route));
  const toParent = invert(parentPageMatrix(after, connector));
  const origin = applyToPoint(toParent, { x: built.group.x, y: built.group.y });
  return { ...built, group: { ...built.group, x: origin.x, y: origin.y } };
}

/**
 * How far the connector itself was dragged: the gap between where it is and where its
 * ends put it, when only the connector moved. Zero once it has been rebuilt.
 */
function dragDelta(
  after: DxhDocument,
  connector: Connector,
  info: ConnectorInfo,
  changed: ReadonlySet<NodeId>,
): Point {
  const none = { x: 0, y: 0 };
  if (!changed.has(connector.id) || connector.childIds.length === 0) return none;
  if (endTouched(after, info.start, changed) || endTouched(after, info.end, changed)) return none;
  const expected = build(after, connector, info).group;
  if (expected.width !== connector.width || expected.height !== connector.height) return none;
  return { x: connector.x - expected.x, y: connector.y - expected.y };
}

function rebuilt(
  before: DxhDocument,
  after: DxhDocument,
  connector: Connector,
  changed: ReadonlySet<NodeId>,
) {
  const { start, end } = connector.connector;
  const kept: ConnectorInfo = {
    ...connector.connector,
    start: keptEnd(before, after, start, end),
    end: keptEnd(before, after, end, start),
  };
  const delta = dragDelta(after, connector, kept, changed);
  return build(after, connector, {
    ...kept,
    start: shifted(kept.start, delta),
    end: shifted(kept.end, delta),
  });
}

/** Connector IDs in a layers map, remembered per map so repeated edits skip the scan. */
const connectorIdCache = new WeakMap<DxhDocument['nodes'], readonly NodeId[]>();

function connectorIdsOf(nodes: DxhDocument['nodes']): readonly NodeId[] {
  const cached = connectorIdCache.get(nodes);
  if (cached) return cached;
  const found = Object.values(nodes).flatMap((node) => (isConnector(node) ? [node.id] : []));
  connectorIdCache.set(nodes, found);
  return found;
}

/**
 * Connectors that may need rebuilding: those of the document before the change (its map
 * is the same one on every frame of a drag, so the scan is done once) and new ones.
 */
function candidates(before: DxhDocument, after: DxhDocument, ids: readonly NodeId[]): Connector[] {
  const all = new Set([...connectorIdsOf(before.nodes), ...ids]);
  return [...all].map((id) => after.nodes[id]).filter(isConnector);
}

/** Rebuilds the connectors that this change affects. */
export function settleConnectors(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[],
): DxhDocument {
  if (ids.length === 0) return after;
  const changed = new Set(ids);
  const updates: Record<NodeId, DxhNode> = {};
  const removed = new Set<NodeId>();
  for (const node of candidates(before, after, ids)) {
    if (!needsRebuild(after, node, changed)) continue;
    const { group, parts } = rebuilt(before, after, node, changed);
    for (const id of node.childIds) if (!group.childIds.includes(id)) removed.add(id);
    updates[group.id] = group;
    for (const part of parts) updates[part.id] = part;
  }
  if (Object.keys(updates).length === 0) return after;
  if (removed.size === 0) return { ...after, nodes: { ...after.nodes, ...updates } };
  const kept = Object.entries(after.nodes).filter(([id]) => !removed.has(id));
  return { ...after, nodes: { ...Object.fromEntries(kept), ...updates } };
}
