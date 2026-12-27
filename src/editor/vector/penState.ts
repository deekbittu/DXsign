// The path the pen tool is drawing, point by point, in page coordinates. It lives between
// clicks, so it is kept here rather than in a single pointer session.
import { create } from 'zustand';
import type { VectorPoint } from '../../document/nodes/nodeTypes';

interface PenState {
  /** Points placed so far; empty when no path is being drawn. */
  points: readonly VectorPoint[];
  /** ID the finished layer will get, so the preview and the result are the same layer. */
  layerId: string | null;
  setPoints: (points: readonly VectorPoint[], layerId: string) => void;
  clear: () => void;
}

export const usePenStore = create<PenState>()((set) => ({
  points: [],
  layerId: null,
  setPoints: (points, layerId) => {
    set({ points, layerId });
  },
  clear: () => {
    set({ points: [], layerId: null });
  },
}));
