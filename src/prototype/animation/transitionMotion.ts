// Where the leaving and the arriving screens are during a transition. The direction is
// the way the screens move: "left" brings the new screen in from the right edge.
import type { Rect } from '../../document/geometry/rect';
import type { Transition, TransitionDirection } from '../model/reactionTypes';

export interface LayerMotion {
  /** Offset in CSS pixels. */
  readonly dx: number;
  readonly dy: number;
  readonly alpha: number;
  /** True when this layer is drawn above the other one. */
  readonly onTop: boolean;
}

export interface TransitionMotion {
  readonly leaving: LayerMotion;
  readonly arriving: LayerMotion;
}

/** How far the screen underneath shifts during a slide, as a share of the screen. */
export const SLIDE_SHIFT = 0.3;

const STILL: LayerMotion = { dx: 0, dy: 0, alpha: 1, onTop: false };

function unit(direction: TransitionDirection | undefined, device: Rect) {
  switch (direction ?? 'left') {
    case 'left':
      return { x: -device.width, y: 0 };
    case 'right':
      return { x: device.width, y: 0 };
    case 'up':
      return { x: 0, y: -device.height };
    case 'down':
      return { x: 0, y: device.height };
  }
}

function moved(step: { x: number; y: number }, amount: number, onTop: boolean): LayerMotion {
  return { dx: step.x * amount, dy: step.y * amount, alpha: 1, onTop };
}

/** The motion at eased progress p (0 to 1). Instant and smart animate arrive at once here. */
export function transitionMotion(
  transition: Transition,
  device: Rect,
  p: number,
): TransitionMotion {
  const step = unit(transition.direction, device);
  const arrivingOnTop = { ...STILL, onTop: true };
  switch (transition.type) {
    case 'dissolve':
    case 'smart-animate':
      return { leaving: STILL, arriving: { ...arrivingOnTop, alpha: p } };
    case 'move-in':
      return { leaving: STILL, arriving: moved(step, p - 1, true) };
    case 'move-out':
      return { leaving: moved(step, p, true), arriving: STILL };
    case 'push':
      return { leaving: moved(step, p, false), arriving: moved(step, p - 1, true) };
    case 'slide-in':
      return { leaving: moved(step, p * SLIDE_SHIFT, false), arriving: moved(step, p - 1, true) };
    case 'slide-out':
      return { leaving: moved(step, p, true), arriving: moved(step, (p - 1) * SLIDE_SHIFT, false) };
    case 'instant':
      return { leaving: STILL, arriving: arrivingOnTop };
  }
}
