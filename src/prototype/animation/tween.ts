// In-between values for smart animate: numbers, #rrggbb colours, and the parts of a
// layer that animate (position, size, rotation, opacity, corner radius, solid fill colour
// and stroke). Everything else comes from the layer being animated to.
import type { DxhNode } from '../../document/nodes/nodeTypes';
import type { Paint, Stroke } from '../../document/nodes/paintTypes';

const HEX_COLOR = /^#([0-9a-f]{6})$/i;
const HEX_BASE = 16;
const CHANNEL_BITS = 8;
const CHANNEL_MAX = 255;
const HEX_DIGITS = 6;
const CHANNELS = [2, 1, 0];

export function mix(from: number, to: number, p: number): number {
  return from + (to - from) * p;
}

/** Mixes two #rrggbb colours; anything else jumps to the target colour. */
export function mixColor(from: string, to: string, p: number): string {
  const a = HEX_COLOR.exec(from)?.[1];
  const b = HEX_COLOR.exec(to)?.[1];
  if (!a || !b) return to;
  const av = Number.parseInt(a, HEX_BASE);
  const bv = Number.parseInt(b, HEX_BASE);
  const value = CHANNELS.reduce((sum, channel) => {
    const shift = channel * CHANNEL_BITS;
    const mixed = Math.round(
      mix((av >> shift) & CHANNEL_MAX, (bv >> shift) & CHANNEL_MAX, Math.min(1, Math.max(0, p))),
    );
    return sum + mixed * 2 ** shift;
  }, 0);
  return `#${value.toString(HEX_BASE).padStart(HEX_DIGITS, '0')}`;
}

function mixFills(from: readonly Paint[], to: readonly Paint[], p: number): readonly Paint[] {
  return to.map((paint, index) => {
    const before = from[index];
    if (paint.type !== 'solid' || before?.type !== 'solid') return paint;
    return {
      ...paint,
      color: mixColor(before.color, paint.color, p),
      opacity: mix(before.opacity, paint.opacity, p),
    };
  });
}

function mixStrokes(from: readonly Stroke[], to: readonly Stroke[], p: number): readonly Stroke[] {
  return to.map((stroke, index) => {
    const before = from[index];
    if (!before) return stroke;
    return {
      ...stroke,
      color: mixColor(before.color, stroke.color, p),
      opacity: mix(before.opacity, stroke.opacity, p),
      weight: mix(before.weight, stroke.weight, p),
    };
  });
}

/** The layer `to` at progress p on its way from how `from` looks. */
export function tweenNode(from: DxhNode, to: DxhNode, p: number): DxhNode {
  const tweened = {
    ...to,
    x: mix(from.x, to.x, p),
    y: mix(from.y, to.y, p),
    width: mix(from.width, to.width, p),
    height: mix(from.height, to.height, p),
    rotation: mix(from.rotation, to.rotation, p),
    opacity: mix(from.visible ? from.opacity : 0, to.visible ? to.opacity : 0, p),
    visible: from.visible || to.visible,
    fills: mixFills(from.fills, to.fills, p),
    strokes: mixStrokes(from.strokes, to.strokes, p),
  };
  if ('cornerRadius' in to && 'cornerRadius' in from) {
    return { ...tweened, cornerRadius: mix(from.cornerRadius, to.cornerRadius, p) } as DxhNode;
  }
  return tweened;
}
