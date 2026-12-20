// Remembers where the open document lives on disk (if anywhere), so Save can write back
// to the same file.
import { create } from 'zustand';
import type { FileLocation } from '../platform/platformAdapter';

interface CurrentFileState {
  location: FileLocation | null;
  setLocation: (location: FileLocation | null) => void;
}

export const useCurrentFileStore = create<CurrentFileState>()((set) => ({
  location: null,
  setLocation: (location) => {
    set({ location });
  },
}));
