// When autosave last succeeded, for the status bar.
import { create } from 'zustand';

interface AutosaveStatusState {
  lastAutosavedAt: Date | null;
  setLastAutosavedAt: (time: Date | null) => void;
}

export const useAutosaveStatusStore = create<AutosaveStatusState>()((set) => ({
  lastAutosavedAt: null,
  setLastAutosavedAt: (time) => {
    set({ lastAutosavedAt: time });
  },
}));
