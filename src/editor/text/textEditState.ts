// The text layer being typed into: its layer as it was when editing started (or the new
// layer, not yet in the document), the text typed so far and the selected range. Typing
// shows a live preview; finishing turns it into one undo step.
import { create } from 'zustand';
import type { TextNode } from '../../document/nodes/nodeTypes';

export interface TextRange {
  readonly start: number;
  readonly end: number;
}

interface TextEditState {
  /** The layer when editing started; null when nothing is being edited. */
  original: TextNode | null;
  /** True for a layer made by the text tool that isn't in the document yet. */
  isNew: boolean;
  characters: string;
  selection: TextRange;
  start: (original: TextNode, isNew: boolean, selection: TextRange) => void;
  update: (characters: string, selection: TextRange) => void;
  select: (selection: TextRange) => void;
  clear: () => void;
}

const EMPTY: TextRange = { start: 0, end: 0 };

export const useTextEditStore = create<TextEditState>()((set) => ({
  original: null,
  isNew: false,
  characters: '',
  selection: EMPTY,
  start: (original, isNew, selection) => {
    set({ original, isNew, characters: original.characters, selection });
  },
  update: (characters, selection) => {
    set({ characters, selection });
  },
  select: (selection) => {
    set({ selection });
  },
  clear: () => {
    set({ original: null, isNew: false, characters: '', selection: EMPTY });
  },
}));
