// Which screen is showing: the start screen (recent files) or the editor.
import { create } from 'zustand';

export type AppView = 'start' | 'editor';

interface ViewState {
  view: AppView;
  showView: (view: AppView) => void;
}

export const useViewStore = create<ViewState>()((set) => ({
  view: 'start',
  showView: (view) => {
    set({ view });
  },
}));
