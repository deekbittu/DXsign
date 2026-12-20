// Listens for editor shortcuts while the editor is open. Keys typed into text fields,
// menus and dialogs are left alone. Holding the space bar pans like the hand tool.
import { useEffect } from 'react';
import { useEditorStore } from '../editorStore';
import { findShortcut } from './editorShortcuts';

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
    return true;
  return (
    target.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]') !==
    null
  );
}

function onKeyDown(event: KeyboardEvent): void {
  if (isTypingTarget(event.target)) return;
  if (event.code === 'Space') {
    event.preventDefault();
    if (!event.repeat) useEditorStore.getState().setSpacePanning(true);
    return;
  }
  const shortcut = findShortcut(event);
  if (!shortcut) return;
  event.preventDefault();
  shortcut.run();
}

function onKeyUp(event: KeyboardEvent): void {
  if (event.code === 'Space') useEditorStore.getState().setSpacePanning(false);
}

function onBlur(): void {
  useEditorStore.getState().setSpacePanning(false);
}

export function useEditorShortcuts(): void {
  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
}
