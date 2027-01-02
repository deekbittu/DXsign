// Layer types and the values they share. Positions are in the parent's coordinates (the
// page, or the frame the layer sits in); rotation is in degrees, clockwise, around the
// layer's center. Colors are "#rrggbb" with a separate opacity, so files stay readable.
import type { ModeId, StyleLinks, VariableBindings } from '../library/libraryTypes';
import type { Constraints, LayoutGrid, LayoutSizing, AutoLayout } from './layoutTypes';
import type { Effect, Paint, Stroke } from './paintTypes';
import type { DataBinding } from './dataTypes';
import type {
  BoardShapeInfo,
  BoardTableInfo,
  ConnectorInfo,
  InkInfo,
  SectionInfo,
  StampInfo,
  StickyInfo,
  TableCellInfo,
} from '../../whiteboard/model/boardTypes';
import type {
  FrameScrolling,
  OverlaySettings,
  Reaction,
  ScrollBehavior,
} from '../../prototype/model/reactionTypes';

export type * from './paintTypes';
export type * from './layoutTypes';
export type * from './dataTypes';

export type NodeId = string;

export const BLEND_MODES = [
  'normal',
  'darken',
  'multiply',
  'color-burn',
  'lighten',
  'screen',
  'color-dodge',
  'overlay',
  'soft-light',
  'hard-light',
  'difference',
  'exclusion',
  'hue',
  'saturation',
  'color',
  'luminosity',
] as const;

export type BlendMode = (typeof BLEND_MODES)[number];

/** A property people set on each instance: show a layer, or change a text. */
export interface ComponentProperty {
  readonly id: string;
  readonly name: string;
  readonly type: 'boolean' | 'text';
  readonly defaultValue: boolean | string;
  /** The component's layers it drives (visibility for boolean, characters for text). */
  readonly targetIds: readonly NodeId[];
}

export interface ComponentInfo {
  readonly properties: readonly ComponentProperty[];
}

/** Changed fields of one mirrored layer, keyed by the component layer's ID. */
export type InstanceOverrides = Readonly<Record<NodeId, Readonly<Record<string, unknown>>>>;

export interface InstanceInfo {
  readonly componentId: NodeId;
  readonly overrides: InstanceOverrides;
  readonly propertyValues: Readonly<Record<string, boolean | string>>;
}

export type ExportFormat = 'png' | 'jpg' | 'svg' | 'pdf';

/** One file to export: format, scale (1 to 4, for PNG and JPG) and a name suffix. */
export interface ExportSetting {
  readonly format: ExportFormat;
  readonly scale: number;
  readonly suffix: string;
}

/** When a frame was marked ready for developers, as an ISO date and time. */
export interface ReadyForDev {
  readonly markedAt: string;
}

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
  readonly blendMode: BlendMode;
  /** Fills from bottom to top. */
  readonly fills: readonly Paint[];
  readonly strokes: readonly Stroke[];
  readonly effects: readonly Effect[];
  /** When true, this layer is a mask: layers above it in the same parent show only inside it. */
  readonly isMask?: boolean;
  readonly constraints?: Constraints;
  /** Missing means fixed on both axes. */
  readonly layoutSizing?: LayoutSizing;
  /** Styles this layer uses; their values are copied into the layer's own fields. */
  readonly styleIds?: StyleLinks;
  /** Variables driving some of this layer's fields; resolved values are copied in. */
  readonly bindings?: VariableBindings;
  /** In an instance: the component layer this layer mirrors. */
  readonly sourceId?: NodeId;
  /** Files to make when this layer is exported. */
  readonly exportSettings?: readonly ExportSetting[];
  /** Prototype links: what happens when someone interacts with this layer. */
  readonly reactions?: readonly Reaction[];
  /** Inside a scrolling frame: stays put while the frame scrolls (missing: scrolls). */
  readonly scrollBehavior?: ScrollBehavior;
}

export interface RectangleNode extends NodeBase {
  readonly type: 'rectangle';
  readonly cornerRadius: number;
}

export interface EllipseNode extends NodeBase {
  readonly type: 'ellipse';
}

/** A regular polygon that fits the layer's box, first point at the top. */
export interface PolygonNode extends NodeBase {
  readonly type: 'polygon';
  /** 3 or more. */
  readonly pointCount: number;
  readonly cornerRadius: number;
}

export interface StarNode extends NodeBase {
  readonly type: 'star';
  /** 3 or more. */
  readonly pointCount: number;
  /** Inner points' distance from the center, as a share of the outer one (0 to 1). */
  readonly innerRadius: number;
  readonly cornerRadius: number;
}

export type LineCap = 'none' | 'arrow';

/** A straight line from the left middle of its box to the right middle; height is 0. */
export interface LineNode extends NodeBase {
  readonly type: 'line';
  readonly startCap: LineCap;
  readonly endCap: LineCap;
}

export interface FrameNode extends NodeBase {
  readonly type: 'frame';
  readonly cornerRadius: number;
  /** Hide the parts of child layers that fall outside the frame. */
  readonly clipContent: boolean;
  /** Child layers, back to front. */
  readonly childIds: readonly NodeId[];
  readonly layoutGrids: readonly LayoutGrid[];
  /** Present when the frame arranges its children itself. */
  readonly autoLayout?: AutoLayout;
  /** Variable mode for this frame and everything in it (missing: the parent's). */
  readonly variableModeId?: ModeId;
  /** Present when this frame is a component that instances copy. */
  readonly component?: ComponentInfo;
  /** Present when this frame holds variants of one component, side by side. */
  readonly componentSet?: true;
  /** Present when this frame is an instance of a component. */
  readonly instance?: InstanceInfo;
  /** In a prototype: which way the frame scrolls when its content is larger (missing: none). */
  readonly scrolling?: FrameScrolling;
  /** In a prototype: how the frame shows when it opens as an overlay. */
  readonly overlay?: OverlaySettings;
  /** Top-level frames only: the design is finished and can be built (missing: not marked). */
  readonly readyForDev?: ReadyForDev;
  /** A list, list item or form for code export. */
  readonly dataBinding?: DataBinding;
  /** On boards: this frame is a sticky note. */
  readonly sticky?: StickyInfo;
  /** On boards: this frame is a shape with text. */
  readonly boardShape?: BoardShapeInfo;
  /** On boards: this frame is a titled section. */
  readonly section?: SectionInfo;
  /** On boards: this frame is a stamp. */
  readonly stamp?: StampInfo;
  /** On boards: this frame is a table, or one of its cells. */
  readonly boardTable?: BoardTableInfo;
  readonly tableCell?: TableCellInfo;
  /** On boards: the names of the people who voted for this element, once per vote. */
  readonly votes?: readonly string[];
}

/** A point of a vector path. Handles are absolute positions; a missing handle means a sharp corner. */
export interface VectorPoint {
  readonly x: number;
  readonly y: number;
  readonly handleIn?: { readonly x: number; readonly y: number };
  readonly handleOut?: { readonly x: number; readonly y: number };
}

export interface VectorPath {
  readonly points: readonly VectorPoint[];
  readonly closed: boolean;
}

export type FillRule = 'nonzero' | 'evenodd';

/**
 * Free-form paths drawn with the pen or pencil, or made by boolean operations. Points are
 * in the layer's own box (0, 0 to width, height); resizing the layer scales them.
 */
export interface VectorNode extends NodeBase {
  readonly type: 'vector';
  readonly paths: readonly VectorPath[];
  readonly fillRule: FillRule;
  /** On boards: freehand marker or highlighter ink. */
  readonly ink?: InkInfo;
}

/** How a text layer's box follows its text. */
export type TextSizing = 'auto-width' | 'auto-height' | 'fixed';
export type TextAlign = 'left' | 'center' | 'right' | 'justify';
export type TextVerticalAlign = 'top' | 'middle' | 'bottom';

/**
 * Text in one font and size. Auto width grows the box to fit each line; auto height wraps
 * at the box's width and grows its height; fixed keeps both and lets text overflow.
 * Fills color the letters.
 */
export interface TextNode extends NodeBase {
  readonly type: 'text';
  readonly characters: string;
  readonly fontFamily: string;
  /** 100 (thin) to 900 (black); 400 is regular. */
  readonly fontWeight: number;
  readonly italic: boolean;
  readonly fontSize: number;
  /** Line height in pixels; null uses the font's own line height. */
  readonly lineHeight: number | null;
  /** Extra space after each letter, in pixels; may be negative. */
  readonly letterSpacing: number;
  readonly textAlign: TextAlign;
  readonly verticalAlign: TextVerticalAlign;
  readonly sizing: TextSizing;
  /** A field for code export, shown from data. */
  readonly dataBinding?: DataBinding;
}

/**
 * Holds layers together so they move, resize and hide as one. A group has no look of its
 * own: its box always fits its children, and its opacity and blend mode apply to them.
 */
export interface GroupNode extends NodeBase {
  readonly type: 'group';
  readonly childIds: readonly NodeId[];
  /** A list, list item or form for code export. */
  readonly dataBinding?: DataBinding;
  /** On boards: this group is a connector between two layers or points. */
  readonly connector?: ConnectorInfo;
}

export type ShapeNode =
  RectangleNode | EllipseNode | PolygonNode | StarNode | LineNode | VectorNode | TextNode;
export type DxhNode = ShapeNode | FrameNode | GroupNode;
export type NodeType = DxhNode['type'];

export const NODE_TYPES: readonly NodeType[] = [
  'frame',
  'group',
  'rectangle',
  'ellipse',
  'polygon',
  'star',
  'line',
  'vector',
  'text',
];

/** Layers that can contain other layers. */
export type ContainerNode = FrameNode | GroupNode;

export function isContainer(node: DxhNode): node is ContainerNode {
  return node.type === 'frame' || node.type === 'group';
}

/** Layer types with a corner radius. */
export function hasCornerRadius(
  node: DxhNode,
): node is RectangleNode | FrameNode | PolygonNode | StarNode {
  return 'cornerRadius' in node;
}
