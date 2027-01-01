// What the presentation view shows and how each action changes it. Kept as plain data
// and pure functions so every action can be tested without a browser. Navigating
// remembers the previous screen, so Back returns to it with its overlays.
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { Action } from '../model/reactionTypes';

export interface PlayerView {
  /** The top-level frame filling the screen. */
  readonly screenId: NodeId;
  /** Frames open as overlays, bottom to top. */
  readonly overlayIds: readonly NodeId[];
}

export interface PlayerState extends PlayerView {
  /** Views to return to with Back, oldest first. */
  readonly history: readonly PlayerView[];
}

/** History kept for Back; older steps are dropped so a long session stays small. */
export const MAX_HISTORY = 100;

export function startState(screenId: NodeId): PlayerState {
  return { screenId, overlayIds: [], history: [] };
}

function viewOf(state: PlayerState): PlayerView {
  return { screenId: state.screenId, overlayIds: state.overlayIds };
}

function navigate(state: PlayerState, screenId: NodeId): PlayerState {
  if (screenId === state.screenId && state.overlayIds.length === 0) return state;
  const history = [...state.history, viewOf(state)].slice(-MAX_HISTORY);
  return { screenId, overlayIds: [], history };
}

function back(state: PlayerState): PlayerState {
  const previous = state.history.at(-1);
  if (previous) return { ...previous, history: state.history.slice(0, -1) };
  if (state.overlayIds.length > 0) return { ...state, overlayIds: state.overlayIds.slice(0, -1) };
  return state;
}

/**
 * The state after an action. Actions that don't change what is shown (scroll to, open
 * link) return the same state; the caller runs their side effect.
 */
export function applyAction(state: PlayerState, action: Action): PlayerState {
  switch (action.type) {
    case 'navigate':
      return navigate(state, action.destinationId);
    case 'open-overlay':
      if (state.overlayIds.includes(action.destinationId)) return state;
      return { ...state, overlayIds: [...state.overlayIds, action.destinationId] };
    case 'swap-overlay':
      return { ...state, overlayIds: [...state.overlayIds.slice(0, -1), action.destinationId] };
    case 'close-overlay':
      return { ...state, overlayIds: state.overlayIds.slice(0, -1) };
    case 'back':
      return back(state);
    case 'scroll-to':
    case 'open-url':
      return state;
  }
}

/** The frames on screen, bottom to top: the screen, then each overlay. */
export function visibleFrames(state: PlayerView): NodeId[] {
  return [state.screenId, ...state.overlayIds];
}
