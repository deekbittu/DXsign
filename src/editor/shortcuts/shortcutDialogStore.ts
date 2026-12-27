// Whether the keyboard shortcuts dialog is open. Kept apart from the dialog so the
// shortcut table and menus can open it without importing the interface.
import { create } from 'zustand';

interface ShortcutDialogState {
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
}

export const useShortcutDialogStore = create<ShortcutDialogState>()((set) => ({
  isOpen: false,
  setOpen: (isOpen) => {
    set({ isOpen });
  },
}));
