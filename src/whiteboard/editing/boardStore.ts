// Board settings kept in the app, not in files: the name that signs new sticky notes
// (set in Settings, saved on this device), and the color of the next sticky note and
// the outline and fill of the next shape (the last ones picked).
import { create } from 'zustand';
import type { BoardShapeKind, StickyColor } from '../model/boardTypes';

interface BoardState {
  authorName: string;
  stickyColor: StickyColor;
  shapeKind: BoardShapeKind;
  shapeColor: string;
  setAuthorName: (authorName: string) => void;
  setStickyColor: (stickyColor: StickyColor) => void;
  setShapeKind: (shapeKind: BoardShapeKind) => void;
  setShapeColor: (shapeColor: string) => void;
}

export const useBoardStore = create<BoardState>()((set) => ({
  authorName: '',
  stickyColor: 'yellow',
  shapeKind: 'rectangle',
  shapeColor: '#ffffff',
  setAuthorName: (authorName) => {
    set({ authorName });
  },
  setStickyColor: (stickyColor) => {
    set({ stickyColor });
  },
  setShapeKind: (shapeKind) => {
    set({ shapeKind });
  },
  setShapeColor: (shapeColor) => {
    set({ shapeColor });
  },
}));
