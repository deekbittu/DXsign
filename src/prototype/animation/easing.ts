// Easing curves for transitions, as CSS cubic-bezier curves: time in, progress out.
import type { Easing, EasingCurve } from '../model/reactionTypes';

/** The standard CSS control points for ease-in and ease-out. */
const EASE_IN_X = 0.42;
const EASE_OUT_X = 0.58;

const NAMED_CURVES: Readonly<Record<Exclude<Easing['type'], 'custom'>, EasingCurve>> = {
  linear: [0, 0, 1, 1],
  'ease-in': [EASE_IN_X, 0, 1, 1],
  'ease-out': [0, 0, EASE_OUT_X, 1],
  'ease-in-out': [EASE_IN_X, 0, EASE_OUT_X, 1],
};

const SOLVE_STEPS = 12;
const THREE = 3;

function bezier(t: number, p1: number, p2: number): number {
  const inverse = 1 - t;
  return THREE * inverse * inverse * t * p1 + THREE * inverse * t * t * p2 + t * t * t;
}

/** The curve's y for a given x, found by halving the search range. */
function solve(curve: EasingCurve, x: number): number {
  const [x1, y1, x2, y2] = curve;
  let low = 0;
  let high = 1;
  for (let step = 0; step < SOLVE_STEPS * 2; step += 1) {
    const middle = (low + high) / 2;
    if (bezier(middle, x1, x2) < x) low = middle;
    else high = middle;
  }
  return bezier((low + high) / 2, y1, y2);
}

/** Progress (0 to 1, a custom curve may overshoot) at a point in time (0 to 1). */
export function ease(easing: Easing, time: number): number {
  const clamped = Math.min(1, Math.max(0, time));
  if (clamped === 0 || clamped === 1) return clamped;
  const curve =
    easing.type === 'custom' ? (easing.curve ?? NAMED_CURVES.linear) : NAMED_CURVES[easing.type];
  return solve(curve, clamped);
}
