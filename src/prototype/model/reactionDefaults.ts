// The link a new connection starts with: a click that navigates to the frame, shown
// instantly; one added from the panel goes back. People then change trigger, action and
// transition in the Prototype panel.
import { createId } from '../../document/createId';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type {
  Easing,
  OverlaySettings,
  PresentationSettings,
  Reaction,
  Transition,
} from './reactionTypes';

/** Long enough to see, short enough not to slow people down. */
export const DEFAULT_DURATION_MS = 300;
export const DEFAULT_EASING: Easing = { type: 'ease-out' };
export const INSTANT_TRANSITION: Transition = {
  type: 'instant',
  durationMs: DEFAULT_DURATION_MS,
  easing: DEFAULT_EASING,
};

/** A link added with the panel's + button: on click, go back to the previous screen. */
export function newBackReaction(): Reaction {
  return {
    id: createId('link'),
    trigger: { type: 'click' },
    action: { type: 'back' },
    transition: INSTANT_TRANSITION,
  };
}

export function newNavigateReaction(destinationId: NodeId): Reaction {
  return {
    id: createId('link'),
    trigger: { type: 'click' },
    action: { type: 'navigate', destinationId },
    transition: INSTANT_TRANSITION,
  };
}

/** How an overlay opens until its settings are changed: centred, dimming what is behind. */
export const DEFAULT_OVERLAY: OverlaySettings = {
  position: 'center',
  closeOnOutsideClick: true,
  background: { color: '#000000', opacity: 0.4 },
};

/** The presentation shows each frame at its own size on a dark background. */
export const DEFAULT_PRESENTATION: PresentationSettings = { device: null, background: '#1e1e1e' };
