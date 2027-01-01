// The running presentation: which page and start screen it plays, what is on screen now,
// and the layers briefly highlighted after a click on nothing. Opening and closing the
// presentation never changes the document. A change made by a link with a transition
// keeps the view it came from until the animation ends.
import { create } from 'zustand';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { Point } from '../../document/geometry/matrix';
import type { Action, Transition } from '../model/reactionTypes';
import type { ScrollOffsets } from './scrolling';
import { applyAction, startState, type PlayerState } from './playerState';

/** A change of view that is still animating. */
export interface PlayerAnimation {
  readonly from: PlayerState;
  readonly transition: Transition;
  /** performance.now() when it started. */
  readonly startedAt: number;
}

export interface PlayerSession {
  readonly pageId: string;
  readonly startId: NodeId;
  readonly state: PlayerState;
  readonly animation: PlayerAnimation | null;
  /** How far each scrolled frame is scrolled; a new screen starts at the top. */
  readonly scroll: ScrollOffsets;
}

interface PlayerStore {
  session: PlayerSession | null;
  /** Layers with links, highlighted for a moment to show where to click. */
  hints: readonly NodeId[];
  open: (pageId: string, startId: NodeId) => void;
  close: () => void;
  restart: () => void;
  /** Runs an action; with a transition other than instant, the change animates. */
  run: (action: Action, transition?: Transition) => void;
  finishAnimation: () => void;
  setScroll: (frameId: NodeId, offset: Point) => void;
  /** Replaces what is on screen, used to undo hover and press links when they end. */
  restore: (state: PlayerState) => void;
  setHints: (hints: readonly NodeId[]) => void;
}

const NO_HINTS: readonly NodeId[] = [];

function animationFor(from: PlayerState, transition: Transition | undefined) {
  if (!transition || transition.type === 'instant' || transition.durationMs <= 0) return null;
  return { from, transition, startedAt: performance.now() };
}

function newSession(pageId: string, startId: NodeId): PlayerSession {
  return { pageId, startId, state: startState(startId), animation: null, scroll: {} };
}

function afterAction(session: PlayerSession, action: Action, transition?: Transition) {
  const state = applyAction(session.state, action);
  if (state === session.state) return session;
  const animation = animationFor(session.state, transition);
  const scroll = state.screenId === session.state.screenId ? session.scroll : {};
  return { ...session, state, animation, scroll };
}

type SessionChange = (session: PlayerSession) => PlayerSession;

export const usePlayerStore = create<PlayerStore>()((set) => {
  const change = (update: SessionChange) => {
    set(({ session }) => (session ? { session: update(session) } : {}));
  };
  return {
    session: null,
    hints: NO_HINTS,
    open: (pageId, startId) => {
      set({ session: newSession(pageId, startId), hints: NO_HINTS });
    },
    close: () => {
      set({ session: null, hints: NO_HINTS });
    },
    restart: () => {
      change((session) => newSession(session.pageId, session.startId));
    },
    run: (action, transition) => {
      change((session) => afterAction(session, action, transition));
    },
    setScroll: (frameId, offset) => {
      change((session) => ({ ...session, scroll: { ...session.scroll, [frameId]: offset } }));
    },
    finishAnimation: () => {
      change((session) => (session.animation ? { ...session, animation: null } : session));
    },
    restore: (state) => {
      change((session) => ({ ...session, state, animation: null }));
    },
    setHints: (hints) => {
      set({ hints: hints.length === 0 ? NO_HINTS : hints });
    },
  };
});
