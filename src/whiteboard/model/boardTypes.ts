// Saved data of whiteboard elements. A sticky note is a frame with `sticky` set: its first
// child is the note's text and, when the note has an author, its second child is the
// author label. Keeping stickies as frames means every design tool (move, copy, export)
// already works on them, and pasting one into a design file needs no conversion.

/** The eight sticky note colors, as names saved in the file. */
export const STICKY_COLORS = [
  'yellow',
  'orange',
  'red',
  'pink',
  'violet',
  'blue',
  'teal',
  'green',
] as const;

export type StickyColor = (typeof STICKY_COLORS)[number];

/** The paper color of each sticky color, as "#rrggbb". */
export const STICKY_COLOR_VALUES: Readonly<Record<StickyColor, string>> = {
  yellow: '#fff2a8',
  orange: '#ffd3a1',
  red: '#ffb3ad',
  pink: '#ffc4e1',
  violet: '#dccaff',
  blue: '#b9dcff',
  teal: '#aeeee3',
  green: '#c7efb3',
};

export interface StickyInfo {
  readonly color: StickyColor;
  /** Who wrote the note, from Settings; missing when no name was set. */
  readonly author?: string;
}

export function isStickyColor(value: unknown): value is StickyColor {
  return typeof value === 'string' && (STICKY_COLORS as readonly string[]).includes(value);
}

/** Outlines a board shape can have. */
export const BOARD_SHAPE_KINDS = [
  'rectangle',
  'rounded',
  'ellipse',
  'diamond',
  'triangle',
  'bubble',
] as const;

export type BoardShapeKind = (typeof BOARD_SHAPE_KINDS)[number];

/**
 * A board shape is a frame with `boardShape` set and no look of its own: its first child
 * draws the outline (a rectangle, ellipse, polygon or vector), its second is the text.
 */
export interface BoardShapeInfo {
  readonly shape: BoardShapeKind;
}

export type ConnectorSide = 'top' | 'right' | 'bottom' | 'left' | 'auto';
export type ConnectorRoute = 'straight' | 'elbow' | 'curved';

/** One end of a connector: attached to a layer's side, or a free point on the page. */
export type ConnectorEnd =
  | { readonly nodeId: string; readonly side: ConnectorSide }
  | { readonly x: number; readonly y: number };

/**
 * A connector is a group with `connector` set. Its children (the line, arrowheads and
 * label) are worked out from the ends after every change, so they follow attached layers.
 */
export interface ConnectorInfo {
  readonly start: ConnectorEnd;
  readonly end: ConnectorEnd;
  readonly route: ConnectorRoute;
  readonly startArrow: boolean;
  readonly endArrow: boolean;
  /** Text shown in the middle of the line; empty for none. */
  readonly label: string;
}

/** Colors offered for board shapes, as "#rrggbb": white, gray, then the sticky colors. */
export const BOARD_SHAPE_COLORS: readonly string[] = [
  '#ffffff',
  '#d9d9d9',
  ...STICKY_COLORS.map((color) => STICKY_COLOR_VALUES[color]),
];
