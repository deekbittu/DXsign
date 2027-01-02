// Checks shortcut labels on Windows/Linux and macOS, and that every listed shortcut has a
// name in messages and a unique key combination.
import { worksInDocument } from '../../whiteboard/editing/boardMode';
import { messages } from '../../ui/messages';
import { EDITOR_SHORTCUTS } from './editorShortcuts';
import { comboLabel, shortcutLabel } from './shortcutLabels';

describe('shortcut labels', () => {
  it('writes combinations the way each system does', () => {
    const redo = { code: 'KeyZ', command: true, shift: true };
    expect(comboLabel(redo, false)).toBe('Ctrl+Shift+Z');
    expect(comboLabel(redo, true)).toBe('⇧⌘Z');
    expect(shortcutLabel('bringForward', false)).toBe('Ctrl+]');
    expect(shortcutLabel('zoomFit', false)).toBe('Shift+1');
  });

  it.each([false, true])(
    'names every shortcut and never gives two the same keys (board: %s)',
    (isBoard) => {
      const seen = new Set<string>();
      for (const shortcut of EDITOR_SHORTCUTS) {
        expect(messages.shortcuts.names[shortcut.id]).toBeTruthy();
        if (!worksInDocument(shortcut.id, isBoard)) continue;
        for (const combo of shortcut.combos) {
          const label = comboLabel(combo, false);
          expect(seen.has(label)).toBe(false);
          seen.add(label);
        }
      }
    },
  );
});
