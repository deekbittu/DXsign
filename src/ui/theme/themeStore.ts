// UI state for the color theme. Dark is the default; light is optional.
import { create } from 'zustand';

export type DxsignColorScheme = 'dark' | 'light';

interface ThemeState {
  colorScheme: DxsignColorScheme;
  setColorScheme: (colorScheme: DxsignColorScheme) => void;
  toggleColorScheme: () => void;
}

export const DEFAULT_COLOR_SCHEME: DxsignColorScheme = 'dark';

export const useThemeStore = create<ThemeState>()((set) => ({
  colorScheme: DEFAULT_COLOR_SCHEME,
  setColorScheme: (colorScheme) => {
    set({ colorScheme });
  },
  toggleColorScheme: () => {
    set((state) => ({ colorScheme: state.colorScheme === 'dark' ? 'light' : 'dark' }));
  },
}));
