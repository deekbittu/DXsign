// Small builders the templates are made of: sticky notes, shapes and sections with their
// text already in place, and connectors between them. Each returns the layers to add,
// parent first.
import type { DxhNode, FrameNode, NodeId } from '../../document/nodes/nodeTypes';
import { createConnector } from '../connectors/connectorActions';
import type { BoardShapeKind, ConnectorSide, StickyColor } from '../model/boardTypes';
import { createSection } from '../sections/sections';
import { createBoardShapeNodes } from '../shapes/boardShapes';
import { createStickyNodes, STICKY_SIZE } from '../stickies/createSticky';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function withText(nodes: DxhNode[], textIndex: number, characters: string): DxhNode[] {
  return nodes.map((node, index) =>
    index === textIndex && node.type === 'text' ? { ...node, characters } : node,
  );
}

/** A sticky note with its top-left corner at (x, y), named after its text. */
export function note(
  parentId: string,
  x: number,
  y: number,
  color: StickyColor,
  text: string,
): DxhNode[] {
  const nodes = createStickyNodes(
    { parentId, x, y, width: STICKY_SIZE, height: STICKY_SIZE },
    color,
    '',
  );
  const [frame, ...rest] = withText(nodes, 1, text);
  return frame ? [{ ...frame, name: text }, ...rest] : rest;
}

/** A shape with text. */
export function shape(
  parentId: string,
  box: Box,
  kind: BoardShapeKind,
  text: string,
  color?: string,
): DxhNode[] {
  return withText(createBoardShapeNodes({ parentId, ...box }, kind, color), 2, text);
}

/** A titled section. */
export function section(parentId: string, box: Box, title: string, color?: string): FrameNode {
  return { ...createSection({ parentId, ...box }, color), name: title };
}

/** A connector from one layer to another, with an optional label. */
export function link(
  parentId: string,
  from: NodeId,
  to: NodeId,
  sides: readonly [ConnectorSide, ConnectorSide] = ['auto', 'auto'],
  label = '',
): DxhNode {
  const connector = createConnector(
    parentId,
    { nodeId: from, side: sides[0] },
    { nodeId: to, side: sides[1] },
  );
  return connector.connector
    ? { ...connector, connector: { ...connector.connector, label } }
    : connector;
}

/** The ID of the first layer in a list (the element itself). */
export function idOf(nodes: readonly DxhNode[]): NodeId {
  return nodes[0]?.id ?? '';
}
