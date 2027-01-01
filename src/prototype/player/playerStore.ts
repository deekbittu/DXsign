// The running presentation: which page and start screen it plays, what is on screen now,
// and the layers briefly highlighted after a click on nothing. Opening and closing the
// presentation never changes the document.
import { create } from 'zustand';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { Action } from '../model/reactionTypes';
import { applyAction, startState, type PlayerState } from './playerState';

export interface PlayerSession {
  readonly pageId: string;
  readonly startId: NodeId;
  readonly state: PlayerState;
}

interface PlayerStore {
  session: PlayerSession | null;
  /** Layers with links, highlighted for a moment to show where to click. */
  hints: readonly NodeId[];
  open: (pageId: string, startId: NodeId) => void;
  close: () => void;
  restart: () => void;
  run: (action: Action) => void;
  /** Replaces what is on screen, used to undo hover and press links when they end. */
  restore: (state: PlayerState) => void;
  setHints: (hints: readonly NodeId[]) => void;
}

const NO_HINTS: readonly NodeId[] = [];

export const usePlayerStore = create<PlayerStore>()((set) => ({
  session: null,
  hints: NO_HINTS,
  open: (pageId, startId) => {
    set({ session: { pageId, startId, state: startState(startId) }, hints: NO_HINTS });
  },
  close: () => {
    set({ session: null, hints: NO_HINTS });
  },
  restart: () => {
    set(({ session }) =>
      session ? { session: { ...session, state: startState(session.startId) } } : {},
    );
  },
  run: (action) => {
    set(({ session }) => {
      if (!session) return {};
      const state = applyAction(session.state, action);
      return state === session.state ? {} : { session: { ...session, state } };
    });
  },
  restore: (state) => {
    set(({ session }) => (session ? { session: { ...session, state } } : {}));
  },
  setHints: (hints) => {
    set({ hints: hints.length === 0 ? NO_HINTS : hints });
  },
}));
