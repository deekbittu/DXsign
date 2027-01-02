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

/**
 * A section is a frame with `section` set: a titled area (its name is the title) whose
 * children move with it.
 */
export interface SectionInfo {
  readonly color: string;
}

export const STAMP_KINDS = ['thumbsUp', 'heart', 'star', 'check', 'question', 'plusOne'] as const;
export type StampKind = (typeof STAMP_KINDS)[number];

/** A stamp is a small round frame with `stamp` set; its children draw the symbol. */
export interface StampInfo {
  readonly kind: StampKind;
  /** Who stamped, from Settings; missing when no name was set. */
  readonly author?: string;
}

export type InkBrush = 'marker' | 'highlighter';

/** Freehand ink is a vector layer with `ink` set. Highlighter ink sits below everything. */
export interface InkInfo {
  readonly brush: InkBrush;
}

/** Colors offered for marker ink, as "#rrggbb". */
export const INK_COLORS: readonly string[] = [
  '#8a8a8a',
  '#e5484d',
  '#f08c00',
  '#2f9e44',
  '#1c7ed6',
  '#7048e8',
];

/** Colors offered for highlighter ink, drawn see-through. */
export const HIGHLIGHT_COLORS: readonly string[] = [
  '#ffe066',
  '#ff8fab',
  '#8ce99a',
  '#74c0fc',
  '#d0bfff',
];

/** Colors offered for sections. */
export const SOFT_COLORS: readonly string[] = STICKY_COLORS.map(
  (color) => STICKY_COLOR_VALUES[color],
);

/** A board table is a frame with `boardTable` set; its children are its cells, row by row. */
export interface BoardTableInfo {
  readonly rows: number;
  readonly columns: number;
}

/** A table cell is a frame with `tableCell` set, holding one text layer. */
export interface TableCellInfo {
  readonly row: number;
  readonly column: number;
}
