// The math of resizing: which edges a handle moves, the new box in the selection's own
// coordinates, and where each layer ends up. Kept free of editor state so it is easy to test.
import type { Point } from '../../document/geometry/matrix';
import type { HandleId } from '../selection/selectionFrame';

/** A box by its edges, in the selection box's own coordinates. */
export interface Edges {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface ResizeOptions {
  /** Keep the width-to-height ratio (Shift). */
  readonly keepRatio: boolean;
  /** Resize around the center (Alt). */
  readonly fromCenter: boolean;
}

const HALF = 0.5;

export function movesLeft(handle: HandleId): boolean {
  return handle.includes('w');
}
export function movesRight(handle: HandleId): boolean {
  return handle.includes('e');
}
export function movesTop(handle: HandleId): boolean {
  return handle.includes('n');
}
export function movesBottom(handle: HandleId): boolean {
  return handle.includes('s');
}

function keepRatio(edges: Edges, handle: HandleId, ratio: number): Edges {
  const width = edges.right - edges.left;
  const height = edges.bottom - edges.top;
  const isCorner = handle.length === 2;
  const useWidth = isCorner
    ? Math.abs(width) / ratio >= Math.abs(height)
    : movesLeft(handle) || movesRight(handle);
  if (useWidth) {
    const nextHeight = (Math.abs(width) / ratio) * Math.sign(height || 1);
    if (movesTop(handle)) return { ...edges, top: edges.bottom - nextHeight };
    if (movesBottom(handle) || isCorner) return { ...edges, bottom: edges.top + nextHeight };
    const middle = (edges.top + edges.bottom) * HALF;
    return { ...edges, top: middle - nextHeight * HALF, bottom: middle + nextHeight * HALF };
  }
  const nextWidth = Math.abs(height) * ratio * Math.sign(width || 1);
  if (movesLeft(handle)) return { ...edges, left: edges.right - nextWidth };
  if (movesRight(handle) || isCorner) return { ...edges, right: edges.left + nextWidth };
  const middle = (edges.left + edges.right) * HALF;
  return { ...edges, left: middle - nextWidth * HALF, right: middle + nextWidth * HALF };
}

/** New edges after dragging `handle` to `pointer` (both in the box's own coordinates). */
export function resizeEdges(
  width: number,
  height: number,
  handle: HandleId,
  pointer: Point,
  options: ResizeOptions,
): Edges {
  let edges: Edges = { left: 0, top: 0, right: width, bottom: height };
  if (movesLeft(handle)) edges = { ...edges, left: pointer.x };
  if (movesRight(handle)) edges = { ...edges, right: pointer.x };
  if (movesTop(handle)) edges = { ...edges, top: pointer.y };
  if (movesBottom(handle)) edges = { ...edges, bottom: pointer.y };
  if (options.fromCenter) {
    if (movesLeft(handle)) edges = { ...edges, right: width - edges.left };
    if (movesRight(handle)) edges = { ...edges, left: width - edges.right };
    if (movesTop(handle)) edges = { ...edges, bottom: height - edges.top };
    if (movesBottom(handle)) edges = { ...edges, top: height - edges.bottom };
  }
  if (options.keepRatio && width > 0 && height > 0)
    edges = keepRatio(edges, handle, width / height);
  return edges;
}

/** Edges with left ≤ right and top ≤ bottom, so dragging past the opposite edge flips the box. */
export function normalizeEdges(edges: Edges): Edges {
  return {
    left: Math.min(edges.left, edges.right),
    right: Math.max(edges.left, edges.right),
    top: Math.min(edges.top, edges.bottom),
    bottom: Math.max(edges.top, edges.bottom),
  };
}

/** Maps a point of the old box (0..width, 0..height) into the new edges. */
export function mapIntoEdges(point: Point, width: number, height: number, edges: Edges): Point {
  const scaleX = width === 0 ? 1 : (edges.right - edges.left) / width;
  const scaleY = height === 0 ? 1 : (edges.bottom - edges.top) / height;
  return { x: edges.left + point.x * scaleX, y: edges.top + point.y * scaleY };
}
