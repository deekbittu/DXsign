// Keyboard shortcuts for files: Ctrl/Cmd+O open, Ctrl/Cmd+S save, Shift+Ctrl/Cmd+S save as.
// New design has no shortcut because browsers reserve Ctrl/Cmd+N for a new window.
import { useEffect } from 'react';
import { openDesign, saveDesign } from './fileCommands';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const modifierLabel = isMac ? '⌘' : 'Ctrl+';
const shiftLabel = isMac ? '⇧' : 'Shift+';

export const FILE_SHORTCUT_LABELS = {
  open: `${modifierLabel}O`,
  save: `${modifierLabel}S`,
  saveAs: `${shiftLabel}${modifierLabel}S`,
} as const;

function handleFileShortcut(event: KeyboardEvent): void {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 's') {
    event.preventDefault();
    void saveDesign(event.shiftKey ? 'saveAs' : 'save');
  } else if (key === 'o' && !event.shiftKey) {
    event.preventDefault();
    void openDesign();
  }
}

export function useFileShortcuts(isEnabled: boolean): void {
  useEffect(() => {
    if (!isEnabled) return;
    // Capture phase, because text fields stop key events from bubbling up to the window.
    window.addEventListener('keydown', handleFileShortcut, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleFileShortcut, { capture: true });
    };
  }, [isEnabled]);
}
