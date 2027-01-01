// Changes to a link's transition that keep it complete: directional transitions always
// have a direction, and custom easing always has a curve.
import type {
  EasingCurve,
  EasingType,
  Transition,
  TransitionDirection,
  TransitionType,
} from './reactionTypes';

/** Transitions that move screens and so need a direction. */
export const DIRECTIONAL_TRANSITIONS: ReadonlySet<TransitionType> = new Set([
  'move-in',
  'move-out',
  'push',
  'slide-in',
  'slide-out',
]);

export const DEFAULT_DIRECTION: TransitionDirection = 'left';
/** The CSS "ease" curve's control points, where custom easing starts from. */
const EASE_X = 0.25;
const EASE_Y1 = 0.1;
export const DEFAULT_CURVE: EasingCurve = [EASE_X, EASE_Y1, EASE_X, 1];

export function withTransitionType(transition: Transition, type: TransitionType): Transition {
  const { direction, ...rest } = transition;
  if (!DIRECTIONAL_TRANSITIONS.has(type)) return { ...rest, type };
  return { ...rest, type, direction: direction ?? DEFAULT_DIRECTION };
}

export function withEasingType(transition: Transition, type: EasingType): Transition {
  if (type !== 'custom') return { ...transition, easing: { type } };
  return { ...transition, easing: { type, curve: transition.easing.curve ?? DEFAULT_CURVE } };
}

export function withCurvePoint(transition: Transition, index: number, value: number): Transition {
  const curve = [...(transition.easing.curve ?? DEFAULT_CURVE)];
  curve[index] = value;
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] = curve;
  return { ...transition, easing: { type: 'custom', curve: [x1, y1, x2, y2] } };
}
