// Works out the red measurement lines Inspect mode draws between two layers: the gaps
// between them when they sit apart, or the space on each side when one sits inside the
// other. Everything is in page units on axis-aligned bounds, so rotated layers measure by
// the box around them.
import type { Point } from '../../document/geometry/matrix';
import type { Rect } from '../../document/geometry/rect';

export type MeasureSide = 'top' | 'bottom' | 'left' | 'right';

export interface MeasureLine {
  /** Which side of the inner or first layer the space is on. */
  readonly side: MeasureSide;
  readonly from: Point;
  readonly to: Point;
  /** The length of the line in page units, shown on its label. */
  readonly distance: number;
}

export interface Measurement {
  readonly lines: readonly MeasureLine[];
  /** Thin guides from a gap line to the far layer when the layers don't line up. */
  readonly extensions: readonly (readonly [Point, Point])[];
}

const HALF = 0.5;
const EMPTY: Measurement = { lines: [], extensions: [] };

interface Span {
  readonly start: number;
  readonly end: number;
}

const right = (rect: Rect) => rect.x + rect.width;
const bottom = (rect: Rect) => rect.y + rect.height;
const spanX = (rect: Rect): Span => ({ start: rect.x, end: right(rect) });
const spanY = (rect: Rect): Span => ({ start: rect.y, end: bottom(rect) });

function contains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    right(inner) <= right(outer) &&
    bottom(inner) <= bottom(outer)
  );
}

function line(side: MeasureSide, from: Point, to: Point): MeasureLine {
  return { side, from, to, distance: Math.hypot(to.x - from.x, to.y - from.y) };
}

/** The space on each side of a layer inside another, measured from the inner layer's middle. */
export function measureInside(inner: Rect, outer: Rect): Measurement {
  const centerX = inner.x + inner.width * HALF;
  const centerY = inner.y + inner.height * HALF;
  const lines = [
    line('top', { x: centerX, y: outer.y }, { x: centerX, y: inner.y }),
    line('bottom', { x: centerX, y: bottom(inner) }, { x: centerX, y: bottom(outer) }),
    line('left', { x: outer.x, y: centerY }, { x: inner.x, y: centerY }),
    line('right', { x: right(inner), y: centerY }, { x: right(outer), y: centerY }),
  ].filter((measure) => measure.distance > 0);
  return { lines, extensions: [] };
}

/** Where a gap line crosses: the middle of the overlap, or the middle of the first layer. */
function crossing(first: Span, second: Span): { at: number; overlaps: boolean } {
  const start = Math.max(first.start, second.start);
  const end = Math.min(first.end, second.end);
  if (end >= start) return { at: (start + end) * HALF, overlaps: true };
  return { at: (first.start + first.end) * HALF, overlaps: false };
}

/** The nearer end of a span to a value, where a guide from a gap line meets the layer. */
function nearestEnd(span: Span, value: number): number {
  return value < span.start ? span.start : span.end;
}

type Axis = 'x' | 'y';

function point(axis: Axis, along: number, across: number): Point {
  return axis === 'x' ? { x: along, y: across } : { x: across, y: along };
}

interface MeasureParts {
  lines: MeasureLine[];
  extensions: [Point, Point][];
}

/** The gap between two layers along one axis, or nothing when they overlap on it. */
function gapAlong(axis: Axis, first: Rect, second: Rect, into: MeasureParts): void {
  const [firstAlong, secondAlong] =
    axis === 'x' ? [spanX(first), spanX(second)] : [spanY(first), spanY(second)];
  const [firstAcross, secondAcross] =
    axis === 'x' ? [spanY(first), spanY(second)] : [spanX(first), spanX(second)];
  const isAfter = secondAlong.start >= firstAlong.end;
  const isBefore = secondAlong.end <= firstAlong.start;
  if (!isAfter && !isBefore) return;
  const from = isAfter ? firstAlong.end : firstAlong.start;
  const to = isAfter ? secondAlong.start : secondAlong.end;
  if (from === to) return;
  const cross = crossing(firstAcross, secondAcross);
  const sides: Record<Axis, readonly [MeasureSide, MeasureSide]> = {
    x: ['right', 'left'],
    y: ['bottom', 'top'],
  };
  const side = sides[axis][isAfter ? 0 : 1];
  into.lines.push(line(side, point(axis, from, cross.at), point(axis, to, cross.at)));
  if (!cross.overlaps) {
    const meet = nearestEnd(secondAcross, cross.at);
    into.extensions.push([point(axis, to, cross.at), point(axis, to, meet)]);
  }
}

/**
 * Measures from the selected layer to another one. Inside each other: the space on each
 * side. Apart: the horizontal and vertical gaps. Overlapping without containing: nothing.
 */
export function measureBetween(selected: Rect, other: Rect): Measurement {
  if (contains(other, selected)) return measureInside(selected, other);
  if (contains(selected, other)) return measureInside(other, selected);
  const parts: MeasureParts = { lines: [], extensions: [] };
  gapAlong('x', selected, other, parts);
  gapAlong('y', selected, other, parts);
  return parts.lines.length > 0 ? parts : EMPTY;
}

/** A distance as the labels show it: up to two decimals, no trailing zeros. */
export function formatDistance(value: number): string {
  const DECIMALS = 2;
  return String(Number(value.toFixed(DECIMALS)));
}
