// Checks that the browser platform picks in-place saving only where the browser supports it.
import { createBrowserPlatform } from './createBrowserPlatform';

function fakeWindow(withFilePickers: boolean): Window {
  const pickers = withFilePickers
    ? { showOpenFilePicker: vi.fn(), showSaveFilePicker: vi.fn() }
    : {};
  return { navigator: { storage: {} }, ...pickers } as unknown as Window;
}

describe('createBrowserPlatform', () => {
  it('saves in place on browsers with file pickers (Chrome, Edge)', () => {
    expect(createBrowserPlatform(fakeWindow(true)).files.canSaveInPlace).toBe(true);
  });

  it('falls back to downloads elsewhere (Safari, Firefox)', () => {
    expect(createBrowserPlatform(fakeWindow(false)).files.canSaveInPlace).toBe(false);
  });
});
