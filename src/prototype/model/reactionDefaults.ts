// The link a new connection starts with: a click that navigates to the frame, shown
// instantly. People then change trigger, action and transition in the Prototype panel.
import { createId } from '../../document/createId';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { Easing, Reaction, Transition } from './reactionTypes';

/** Long enough to see, short enough not to slow people down. */
export const DEFAULT_DURATION_MS = 300;
export const DEFAULT_EASING: Easing = { type: 'ease-out' };
export const INSTANT_TRANSITION: Transition = {
  type: 'instant',
  durationMs: DEFAULT_DURATION_MS,
  easing: DEFAULT_EASING,
};

export function newNavigateReaction(destinationId: NodeId): Reaction {
  return {
    id: createId('link'),
    trigger: { type: 'click' },
    action: { type: 'navigate', destinationId },
    transition: INSTANT_TRANSITION,
  };
}
