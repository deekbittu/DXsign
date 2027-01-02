// Board settings kept in the app, not in files: the name that signs new sticky notes
// (set in Settings, saved on this device), and the color of the next sticky note and
// the outline and fill of the next shape, the next stamp and the ink colors (the last
// ones picked).
import { create } from 'zustand';
import type { BoardShapeKind, StampKind, StickyColor } from '../model/boardTypes';

interface BoardState {
  authorName: string;
  stickyColor: StickyColor;
  shapeKind: BoardShapeKind;
  shapeColor: string;
  stampKind: StampKind;
  markerColor: string;
  highlighterColor: string;
  setAuthorName: (authorName: string) => void;
  setStampKind: (stampKind: StampKind) => void;
  setMarkerColor: (markerColor: string) => void;
  setHighlighterColor: (highlighterColor: string) => void;
  setStickyColor: (stickyColor: StickyColor) => void;
  setShapeKind: (shapeKind: BoardShapeKind) => void;
  setShapeColor: (shapeColor: string) => void;
}

export const useBoardStore = create<BoardState>()((set) => ({
  authorName: '',
  stickyColor: 'yellow',
  shapeKind: 'rectangle',
  shapeColor: '#ffffff',
  stampKind: 'thumbsUp',
  markerColor: '#8a8a8a',
  highlighterColor: '#ffe066',
  setStampKind: (stampKind) => {
    set({ stampKind });
  },
  setMarkerColor: (markerColor) => {
    set({ markerColor });
  },
  setHighlighterColor: (highlighterColor) => {
    set({ highlighterColor });
  },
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
