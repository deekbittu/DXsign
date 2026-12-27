// Short, readable SVG path data for exported layers: rectangles and frames (with rounded
// corners as arcs) and ellipses are written by hand; other outlines come from CanvasKit
// with their numbers rounded to keep files small.
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { num } from './svgDefs';

const HALF = 0.5;
const LONG_NUMBER = /-?\d+\.\d{3,}/g;

/** Rounds long decimals in path data to 3 places. */
export function compactPath(pathData: string): string {
  return pathData.replace(LONG_NUMBER, (match) => num(Number(match)));
}

function roundedRect(width: number, height: number, radius: number): string {
  const r = Math.max(0, Math.min(radius, width * HALF, height * HALF));
  const [w, h, rr] = [num(width), num(height), num(r)];
  if (r === 0) return `M0 0H${w}V${h}H0Z`;
  const arc = (x: number, y: number) => `A${rr} ${rr} 0 0 1 ${num(x)} ${num(y)}`;
  return [
    `M${rr} 0H${num(width - r)}`,
    arc(width, r),
    `V${num(height - r)}`,
    arc(width - r, height),
    `H${rr}`,
    arc(0, height - r),
    `V${rr}`,
    arc(r, 0),
    'Z',
  ].join('');
}

function ellipse(width: number, height: number): string {
  const [rx, ry] = [num(width * HALF), num(height * HALF)];
  const arc = `A${rx} ${ry} 0 1 1`;
  return `M0 ${ry}${arc} ${num(width)} ${ry}${arc} 0 ${ry}Z`;
}

/** Hand-written path data for simple shapes, or null for the others. */
export function simpleShapePath(node: DxhNode): string | null {
  if (node.type === 'rectangle' || node.type === 'frame')
    return roundedRect(node.width, node.height, node.cornerRadius);
  if (node.type === 'ellipse') return ellipse(node.width, node.height);
  return null;
}
