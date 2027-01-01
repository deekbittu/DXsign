// Whether the layers panel lists only the frames marked ready for dev. The filter is a
// view choice, not part of the document, so it lives in its own small store.
import { create } from 'zustand';

interface ReadyFilterState {
  readonly readyOnly: boolean;
  setReadyOnly(readyOnly: boolean): void;
}

export const useReadyFilterStore = create<ReadyFilterState>()((set) => ({
  readyOnly: false,
  setReadyOnly: (readyOnly) => {
    set({ readyOnly });
  },
}));
