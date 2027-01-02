// Board settings kept in the app, not in files: the name that signs new sticky notes
// (set in Settings, saved on this device) and the color the next sticky note gets (the
// last one picked).
import { create } from 'zustand';
import type { StickyColor } from '../model/boardTypes';

interface BoardState {
  authorName: string;
  stickyColor: StickyColor;
  setAuthorName: (authorName: string) => void;
  setStickyColor: (stickyColor: StickyColor) => void;
}

export const useBoardStore = create<BoardState>()((set) => ({
  authorName: '',
  stickyColor: 'yellow',
  setAuthorName: (authorName) => {
    set({ authorName });
  },
  setStickyColor: (stickyColor) => {
    set({ stickyColor });
  },
}));
