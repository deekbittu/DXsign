// Turns key combinations into labels people read, such as "Ctrl+Shift+Z" on Windows and
// Linux or "⇧⌘Z" on macOS. Used by the shortcuts dialog and the Edit menu.
import { EDITOR_SHORTCUTS, type KeyCombo } from './editorShortcuts';
import type { ShortcutId } from './shortcutNames';

export const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

const KEY_NAMES: Readonly<Record<string, string>> = {
  BracketLeft: '[',
  BracketRight: ']',
  Equal: '+',
  Minus: '−',
  NumpadAdd: 'Num +',
  NumpadSubtract: 'Num −',
  Slash: '/',
  Quote: "'",
  Delete: 'Delete',
  Backspace: 'Backspace',
  Escape: 'Esc',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
};

function keyName(code: string): string {
  return KEY_NAMES[code] ?? code.replace(/^(Key|Digit)/, '');
}

export function comboLabel(combo: KeyCombo, isMac = IS_MAC): string {
  const key = keyName(combo.code);
  if (isMac)
    return `${combo.alt ? '⌥' : ''}${combo.shift ? '⇧' : ''}${combo.command ? '⌘' : ''}${key}`;
  const parts = [
    combo.command ? 'Ctrl' : '',
    combo.alt ? 'Alt' : '',
    combo.shift ? 'Shift' : '',
    key,
  ];
  return parts.filter((part) => part !== '').join('+');
}

/** The first key combination of a shortcut, as a label. */
export function shortcutLabel(id: ShortcutId, isMac = IS_MAC): string {
  const combo = EDITOR_SHORTCUTS.find((shortcut) => shortcut.id === id)?.combos[0];
  return combo ? comboLabel(combo, isMac) : '';
}
