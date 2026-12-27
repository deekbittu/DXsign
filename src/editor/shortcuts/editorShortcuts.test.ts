// Checks that shortcuts are matched by key position and modifier keys.
import { findShortcut, matchesCombo } from './editorShortcuts';

function key(code: string, init: KeyboardEventInit = {}): KeyboardEvent {
  return new KeyboardEvent('keydown', { code, ...init });
}

describe('editor shortcuts', () => {
  it('treats Ctrl and Cmd the same', () => {
    const combo = { code: 'KeyZ', command: true };
    expect(matchesCombo(key('KeyZ', { ctrlKey: true }), combo)).toBe(true);
    expect(matchesCombo(key('KeyZ', { metaKey: true }), combo)).toBe(true);
    expect(matchesCombo(key('KeyZ'), combo)).toBe(false);
  });

  it('tells Shift combinations apart from plain keys', () => {
    expect(findShortcut(key('KeyR'))).not.toBe(findShortcut(key('KeyR', { shiftKey: true })));
    expect(findShortcut(key('KeyR', { shiftKey: true }))).toBeDefined();
  });

  it('tells Alt combinations apart, and ignores unknown keys', () => {
    expect(findShortcut(key('KeyV', { altKey: true }))?.id).toBe('alignCenterY');
    expect(findShortcut(key('KeyV', { altKey: true, shiftKey: true }))?.id).toBe(
      'distributeVertical',
    );
    expect(findShortcut(key('KeyV', { altKey: true, ctrlKey: true }))).toBeUndefined();
    expect(findShortcut(key('KeyQ'))).toBeUndefined();
  });
});
