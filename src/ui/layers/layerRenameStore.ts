// Which layer, if any, is being renamed in the layers panel.
import { create } from 'zustand';
import type { NodeId } from '../../document/nodes/nodeTypes';

interface LayerRenameState {
  renamingId: NodeId | null;
  setRenaming: (id: NodeId | null) => void;
}

export const useLayerRenameStore = create<LayerRenameState>()((set) => ({
  renamingId: null,
  setRenaming: (renamingId) => {
    set({ renamingId });
  },
}));
