// Checks the theme is restored from settings and every change is saved, and that a
// failed save is explained (DXH-STORE-004).
import { setPlatform } from '../../platform/getPlatform';
import type { PlatformAdapter } from '../../platform/platformAdapter';
import { getProblemReporter } from '../feedback/problems';
import { syncColorSchemePreference } from './themePreference';
import { DEFAULT_COLOR_SCHEME, useThemeStore } from './themeStore';

function usePlatformSettings(
  saved: unknown,
  write: (key: string, value: unknown) => Promise<void>,
) {
  setPlatform({
    settings: { read: () => Promise.resolve(saved), write },
    errorLog: {
      add: () => Promise.resolve(),
      listRecent: () => Promise.resolve([]),
      clear: () => Promise.resolve(),
    },
  } as unknown as PlatformAdapter);
}

describe('syncColorSchemePreference', () => {
  beforeEach(() => {
    useThemeStore.setState({ colorScheme: DEFAULT_COLOR_SCHEME });
  });

  it('restores the saved theme and saves changes', async () => {
    const write = vi.fn(() => Promise.resolve());
    usePlatformSettings('light', write);
    const stop = await syncColorSchemePreference();
    expect(useThemeStore.getState().colorScheme).toBe('light');
    useThemeStore.getState().setColorScheme('dark');
    expect(write).toHaveBeenCalledWith('colorScheme', 'dark');
    stop();
  });

  it('ignores a saved value that is not a theme', async () => {
    usePlatformSettings('purple', () => Promise.resolve());
    const stop = await syncColorSchemePreference();
    expect(useThemeStore.getState().colorScheme).toBe('dark');
    stop();
  });

  it('explains when the theme cannot be saved', async () => {
    usePlatformSettings(undefined, () => Promise.reject(new Error('quota')));
    const stop = await syncColorSchemePreference();
    useThemeStore.getState().setColorScheme('light');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getProblemReporter().sessionProblems()[0]?.code).toBe('DXH-STORE-004');
    stop();
  });
});
