// Creates new layers with sensible defaults. Callers give the position and size.
import { messages } from '../../ui/messages';
import { createId } from '../createId';
import type {
  EllipseNode,
  FrameNode,
  LineNode,
  NodeBase,
  PolygonNode,
  RectangleNode,
  SolidPaint,
  StarNode,
  Stroke,
  TextNode,
} from './nodeTypes';

export const DEFAULT_SHAPE_COLOR = '#d9d9d9';
export const DEFAULT_FRAME_COLOR = '#ffffff';
export const DEFAULT_LINE_COLOR = '#000000';
export const DEFAULT_POLYGON_POINTS = 3;
export const DEFAULT_STAR_POINTS = 5;
export const DEFAULT_STAR_INNER_RADIUS = 0.38;
export const DEFAULT_STROKE_WEIGHT = 1;

export interface NodePlacement {
  readonly parentId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function solidPaint(color: string, opacity = 1): SolidPaint {
  return { type: 'solid', color, opacity, visible: true };
}

export function solidStroke(color: string, weight = DEFAULT_STROKE_WEIGHT): Stroke {
  return { color, opacity: 1, visible: true, weight, align: 'inside' };
}

type BaseFields = Omit<NodeBase, 'id' | 'name' | keyof NodePlacement>;

/** Fields every new layer starts with, apart from its ID, name and placement. */
export function defaultBaseFields(fillColor: string | null): BaseFields {
  return {
    rotation: 0,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'normal',
    fills: fillColor ? [solidPaint(fillColor)] : [],
    strokes: [],
    effects: [],
  };
}

function base(placement: NodePlacement, name: string, fillColor: string | null) {
  return { id: createId('node'), name, ...placement, ...defaultBaseFields(fillColor) };
}

const names = messages.layers.defaultNames;

export function createRectangle(placement: NodePlacement, name?: string): RectangleNode {
  return {
    ...base(placement, name ?? names.rectangle, DEFAULT_SHAPE_COLOR),
    type: 'rectangle',
    cornerRadius: 0,
  };
}

export function createEllipse(placement: NodePlacement, name?: string): EllipseNode {
  return { ...base(placement, name ?? names.ellipse, DEFAULT_SHAPE_COLOR), type: 'ellipse' };
}

export function createPolygon(placement: NodePlacement, name?: string): PolygonNode {
  return {
    ...base(placement, name ?? names.polygon, DEFAULT_SHAPE_COLOR),
    type: 'polygon',
    pointCount: DEFAULT_POLYGON_POINTS,
    cornerRadius: 0,
  };
}

export function createStar(placement: NodePlacement, name?: string): StarNode {
  return {
    ...base(placement, name ?? names.star, DEFAULT_SHAPE_COLOR),
    type: 'star',
    pointCount: DEFAULT_STAR_POINTS,
    innerRadius: DEFAULT_STAR_INNER_RADIUS,
    cornerRadius: 0,
  };
}

/** A line or, with `withArrow`, an arrow pointing to its end. Height is always 0. */
export function createLine(placement: NodePlacement, withArrow = false, name?: string): LineNode {
  const defaultName = withArrow ? names.arrow : names.line;
  return {
    ...base({ ...placement, height: 0 }, name ?? defaultName, null),
    type: 'line',
    strokes: [{ ...solidStroke(DEFAULT_LINE_COLOR), align: 'center' }],
    startCap: 'none',
    endCap: withArrow ? 'arrow' : 'none',
  };
}

export function createFrame(placement: NodePlacement, name?: string): FrameNode {
  return {
    ...base(placement, name ?? names.frame, DEFAULT_FRAME_COLOR),
    type: 'frame',
    cornerRadius: 0,
    clipContent: true,
    childIds: [],
    layoutGrids: [],
  };
}

export const DEFAULT_TEXT_FAMILY = 'IBM Plex Sans';
export const DEFAULT_TEXT_SIZE = 24;
export const DEFAULT_TEXT_WEIGHT = 400;
export const DEFAULT_TEXT_COLOR = '#000000';

/** A new, empty text layer. Auto width unless it was drawn as a box. */
export function createText(placement: NodePlacement, sizing: TextNode['sizing']): TextNode {
  return {
    ...base(placement, names.text, DEFAULT_TEXT_COLOR),
    type: 'text',
    characters: '',
    fontFamily: DEFAULT_TEXT_FAMILY,
    fontWeight: DEFAULT_TEXT_WEIGHT,
    italic: false,
    fontSize: DEFAULT_TEXT_SIZE,
    lineHeight: null,
    letterSpacing: 0,
    textAlign: 'left',
    verticalAlign: 'top',
    sizing,
  };
}
