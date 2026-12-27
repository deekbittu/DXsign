// Defaults for new fills, strokes and effects, and conversions between fill types, so
// switching a fill from solid to gradient keeps its color.
import { DEFAULT_SHAPE_COLOR, solidPaint, solidStroke } from './createNode';
import type { Effect, EffectType, GradientPaint, Paint, Stroke } from './paintTypes';

export const DEFAULT_STROKE_COLOR = '#000000';
export const DEFAULT_SHADOW = {
  color: '#000000',
  opacity: 0.25,
  x: 0,
  y: 4,
  blur: 4,
  spread: 0,
} as const;
export const DEFAULT_BLUR_RADIUS = 4;

const HALF = 0.5;

/** The color a fill is mostly known by: its color, or its first gradient stop. */
export function mainColor(paint: Paint): string {
  if (paint.type === 'solid') return paint.color;
  if (paint.type === 'image') return DEFAULT_SHAPE_COLOR;
  return paint.stops[0]?.color ?? DEFAULT_SHAPE_COLOR;
}

function gradientFrom(color: string, type: GradientPaint['type'], base: Paint): GradientPaint {
  const isLinear = type === 'linear';
  return {
    type,
    stops: [
      { position: 0, color, opacity: 1 },
      { position: 1, color, opacity: 0 },
    ],
    from: isLinear ? { x: HALF, y: 0 } : { x: HALF, y: HALF },
    to: isLinear ? { x: HALF, y: 1 } : { x: 1, y: HALF },
    opacity: base.opacity,
    visible: base.visible,
  };
}

/** Converts a fill to a solid color or gradient, keeping its color, opacity and visibility. */
export function convertPaint(paint: Paint, type: 'solid' | GradientPaint['type']): Paint {
  if (paint.type === type) return paint;
  if (type === 'solid') {
    return { ...solidPaint(mainColor(paint), paint.opacity), visible: paint.visible };
  }
  if (paint.type === 'linear' || paint.type === 'radial') {
    const isLinear = type === 'linear';
    const from = isLinear ? { x: HALF, y: 0 } : { x: HALF, y: HALF };
    const to = isLinear ? { x: HALF, y: 1 } : { x: 1, y: HALF };
    return { ...paint, type, from, to };
  }
  return gradientFrom(mainColor(paint), type, paint);
}

export function newFill(): Paint {
  return solidPaint(DEFAULT_SHAPE_COLOR);
}

export function newStroke(): Stroke {
  return solidStroke(DEFAULT_STROKE_COLOR);
}

export function newEffect(type: EffectType = 'drop-shadow'): Effect {
  if (type === 'layer-blur' || type === 'background-blur') {
    return { type, radius: DEFAULT_BLUR_RADIUS, visible: true };
  }
  return { type, ...DEFAULT_SHADOW, visible: true };
}

/** Converts an effect to another type, keeping visibility (and shadow values when it can). */
export function convertEffect(effect: Effect, type: EffectType): Effect {
  if (effect.type === type) return effect;
  if ((type === 'drop-shadow' || type === 'inner-shadow') && 'color' in effect) {
    return { ...effect, type };
  }
  return { ...newEffect(type), visible: effect.visible };
}
