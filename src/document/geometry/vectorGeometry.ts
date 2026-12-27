// Geometry of vector paths without CanvasKit: turning curves into short straight pieces
// (for hit testing and bounds), scaling, moving, and parsing the SVG path text that
// CanvasKit gives back after a boolean operation.
import type { VectorPath, VectorPoint } from '../nodes/nodeTypes';
import type { Point } from './matrix';
import { rectFromPoints, type Rect } from './rect';

/** Straight pieces per curve when flattening; plenty for hit testing and bounds. */
const CURVE_STEPS = 16;
/** Cubic Bézier weights 3·u²·t and 3·u·t²; also used to turn a quadratic into a cubic. */
const CUBIC_WEIGHT = 3;
const TWO_THIRDS = 2 / CUBIC_WEIGHT;

function cubicAt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = CUBIC_WEIGHT * u * u * t;
  const c = CUBIC_WEIGHT * u * t * t;
  const d = t * t * t;
  return {
    x: a * p0.x + b * c1.x + c * c2.x + d * p1.x,
    y: a * p0.y + b * c1.y + c * c2.y + d * p1.y,
  };
}

/** Each segment of a path: start, its two control points, end. */
export function pathSegments(path: VectorPath): [Point, Point, Point, Point][] {
  const { points, closed } = path;
  const count = closed ? points.length : points.length - 1;
  const segments: [Point, Point, Point, Point][] = [];
  for (let index = 0; index < count; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    if (!start || !end) continue;
    segments.push([start, start.handleOut ?? start, end.handleIn ?? end, end]);
  }
  return segments;
}

export function isCurve([start, c1, c2, end]: readonly [Point, Point, Point, Point]): boolean {
  const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
  return !same(start, c1) || !same(end, c2);
}

/** The path as a polyline (closed paths do not repeat their first point). */
export function flattenPath(path: VectorPath): Point[] {
  const first = path.points[0];
  if (!first) return [];
  const flat: Point[] = [{ x: first.x, y: first.y }];
  for (const segment of pathSegments(path)) {
    const [, , , end] = segment;
    if (!isCurve(segment)) flat.push(end);
    else {
      for (let step = 1; step <= CURVE_STEPS; step += 1) {
        flat.push(cubicAt(...segment, step / CURVE_STEPS));
      }
    }
  }
  if (path.closed) flat.pop();
  return flat;
}

export function pathsBounds(paths: readonly VectorPath[]): Rect | null {
  const all = paths.flatMap(flattenPath);
  return all.length > 0 ? rectFromPoints(all) : null;
}

function mapPoint(point: VectorPoint, map: (p: Point) => Point): VectorPoint {
  const mapped: { -readonly [K in keyof VectorPoint]: VectorPoint[K] } = map(point);
  if (point.handleIn) mapped.handleIn = map(point.handleIn);
  if (point.handleOut) mapped.handleOut = map(point.handleOut);
  return mapped;
}

export function mapPaths(paths: readonly VectorPath[], map: (p: Point) => Point): VectorPath[] {
  return paths.map((path) => ({
    ...path,
    points: path.points.map((point) => mapPoint(point, map)),
  }));
}

export function scalePaths(paths: readonly VectorPath[], scaleX: number, scaleY: number) {
  return mapPaths(paths, (p) => ({ x: p.x * scaleX, y: p.y * scaleY }));
}

/** Reads the M, L, Q, C and Z commands CanvasKit writes (absolute coordinates). */
export function parseSvgPath(data: string): VectorPath[] {
  const tokens = data.match(/[MLQCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? [];
  const paths: VectorPath[] = [];
  let points: VectorPoint[] = [];
  let index = 0;
  const num = () => Number(tokens[index++]);
  const finish = (closed: boolean) => {
    if (points.length > 0) paths.push({ points, closed });
    points = [];
  };
  while (index < tokens.length) {
    const command = (tokens[index++] ?? '').toUpperCase();
    if (command === 'M') {
      finish(false);
      points.push({ x: num(), y: num() });
    } else if (command === 'L') points.push({ x: num(), y: num() });
    else if (command === 'Q' || command === 'C') addCurve(points, command, num);
    else if (command === 'Z') closePath(points, finish);
  }
  finish(false);
  return paths;
}

function addCurve(points: VectorPoint[], command: string, num: () => number): void {
  const last = points.at(-1) ?? { x: 0, y: 0 };
  let c1: Point;
  let c2: Point;
  let end: Point;
  if (command === 'Q') {
    const control = { x: num(), y: num() };
    end = { x: num(), y: num() };
    c1 = {
      x: last.x + TWO_THIRDS * (control.x - last.x),
      y: last.y + TWO_THIRDS * (control.y - last.y),
    };
    c2 = {
      x: end.x + TWO_THIRDS * (control.x - end.x),
      y: end.y + TWO_THIRDS * (control.y - end.y),
    };
  } else {
    c1 = { x: num(), y: num() };
    c2 = { x: num(), y: num() };
    end = { x: num(), y: num() };
  }
  points[points.length - 1] = { ...last, handleOut: c1 };
  points.push({ ...end, handleIn: c2 });
}

/** On Z, a last point that repeats the first is merged into it. */
function closePath(points: VectorPoint[], finish: (closed: boolean) => void): void {
  const first = points[0];
  const last = points.at(-1);
  if (first && last && points.length > 1 && last.x === first.x && last.y === first.y) {
    points.pop();
    points[0] = last.handleIn ? { ...first, handleIn: last.handleIn } : first;
  }
  finish(true);
}

/** SVG path text for the paths, used for CanvasKit and for export. */
export function toSvgPath(paths: readonly VectorPath[]): string {
  const parts: string[] = [];
  for (const path of paths) {
    const first = path.points[0];
    if (!first) continue;
    parts.push(`M${String(first.x)} ${String(first.y)}`);
    for (const segment of pathSegments(path)) {
      const [, c1, c2, end] = segment;
      parts.push(
        isCurve(segment)
          ? `C${[c1.x, c1.y, c2.x, c2.y, end.x, end.y].map(String).join(' ')}`
          : `L${String(end.x)} ${String(end.y)}`,
      );
    }
    if (path.closed) parts.push('Z');
  }
  return parts.join(' ');
}
