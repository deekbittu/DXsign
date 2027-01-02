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
