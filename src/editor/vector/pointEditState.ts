// Point editing of one vector layer: which layer is open for editing and which of its
// points is selected. Double-click a vector or press Enter to start; Escape or Enter ends.
import { create } from 'zustand';
import type { NodeId } from '../../document/nodes/nodeTypes';

export interface PointRef {
  readonly path: number;
  readonly point: number;
}

interface PointEditState {
  layerId: NodeId | null;
  selected: PointRef | null;
  start: (layerId: NodeId) => void;
  select: (point: PointRef | null) => void;
  stop: () => void;
}

export const usePointEditStore = create<PointEditState>()((set) => ({
  layerId: null,
  selected: null,
  start: (layerId) => {
    set({ layerId, selected: null });
  },
  select: (selected) => {
    set({ selected });
  },
  stop: () => {
    set({ layerId: null, selected: null });
  },
}));
