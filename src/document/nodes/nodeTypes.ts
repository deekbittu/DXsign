// Layer types and the values they share. Positions are in the parent's coordinates (the
// page, or the frame the layer sits in); rotation is in degrees, clockwise, around the
// layer's center. Colors are "#rrggbb" with a separate opacity, so files stay readable.

export type NodeId = string;

export interface SolidPaint {
  readonly type: 'solid';
  readonly color: string;
  /** 0 to 1. */
  readonly opacity: number;
  readonly visible: boolean;
}

export type Paint = SolidPaint;

export interface ColumnsOrRowsGrid {
  readonly type: 'columns' | 'rows';
  readonly count: number;
  readonly gutter: number;
  readonly margin: number;
  readonly color: string;
  readonly opacity: number;
  readonly visible: boolean;
}

export interface SquareGrid {
  readonly type: 'grid';
  readonly size: number;
  readonly color: string;
  readonly opacity: number;
  readonly visible: boolean;
}

export type LayoutGrid = ColumnsOrRowsGrid | SquareGrid;

/** Fields every layer has. */
export interface NodeBase {
  readonly id: NodeId;
  readonly name: string;
  /** ID of the page or frame that contains this layer. */
  readonly parentId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
  readonly visible: boolean;
  readonly locked: boolean;
  /** 0 to 1. */
  readonly opacity: number;
}

export interface RectangleNode extends NodeBase {
  readonly type: 'rectangle';
  readonly fills: readonly Paint[];
  readonly cornerRadius: number;
}

export interface FrameNode extends NodeBase {
  readonly type: 'frame';
  readonly fills: readonly Paint[];
  readonly cornerRadius: number;
  /** Hide the parts of child layers that fall outside the frame. */
  readonly clipContent: boolean;
  /** Child layers, back to front. */
  readonly childIds: readonly NodeId[];
  readonly layoutGrids: readonly LayoutGrid[];
}

export type DxhNode = RectangleNode | FrameNode;
export type NodeType = DxhNode['type'];

/** Layers that can contain other layers. */
export type ContainerNode = FrameNode;

export function isContainer(node: DxhNode): node is ContainerNode {
  return node.type === 'frame';
}
