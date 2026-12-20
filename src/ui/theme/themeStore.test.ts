// Checks the color theme defaults to dark and can be switched.
import { DEFAULT_COLOR_SCHEME, useThemeStore } from './themeStore';

describe('themeStore', () => {
  beforeEach(() => {
    useThemeStore.setState({ colorScheme: DEFAULT_COLOR_SCHEME });
  });

  it('starts in the dark theme', () => {
    expect(useThemeStore.getState().colorScheme).toBe('dark');
  });

  it('toggles between dark and light', () => {
    useThemeStore.getState().toggleColorScheme();
    expect(useThemeStore.getState().colorScheme).toBe('light');
    useThemeStore.getState().toggleColorScheme();
    expect(useThemeStore.getState().colorScheme).toBe('dark');
  });
});
