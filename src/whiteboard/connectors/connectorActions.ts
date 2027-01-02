// Making connectors and changing them. A new connector is an empty group with its ends;
// settleDocument builds its line, arrowheads and label in the same step.
import { createId } from '../../document/createId';
import { defaultBaseFields } from '../../document/nodes/createNode';
import type { DxhNode, GroupNode } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import type { ConnectorEnd, ConnectorInfo } from '../model/boardTypes';

export const DEFAULT_CONNECTOR: Omit<ConnectorInfo, 'start' | 'end'> = {
  route: 'elbow',
  startArrow: false,
  endArrow: true,
  label: '',
};

export function createConnector(
  parentId: string,
  start: ConnectorEnd,
  end: ConnectorEnd,
): GroupNode {
  return {
    id: createId('node'),
    name: messages.whiteboard.connectorName,
    parentId,
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    ...defaultBaseFields(null),
    type: 'group',
    childIds: [],
    connector: { ...DEFAULT_CONNECTOR, start, end },
  };
}

/** The connector with some of its settings changed, or null for other layers. */
export function changeConnector(
  node: DxhNode,
  change: Partial<ConnectorInfo>,
): Partial<DxhNode> | null {
  if (node.type !== 'group' || !node.connector) return null;
  return { connector: { ...node.connector, ...change } };
}
