// Remembers the chosen color theme between visits: loads it at start and saves every change.
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter } from '../feedback/problems';
import { useThemeStore, type DxsignColorScheme } from './themeStore';

const COLOR_SCHEME_SETTING = 'colorScheme';

function isColorScheme(value: unknown): value is DxsignColorScheme {
  return value === 'dark' || value === 'light';
}

async function saveColorScheme(colorScheme: DxsignColorScheme): Promise<void> {
  try {
    await getPlatform().settings.write(COLOR_SCHEME_SETTING, colorScheme);
  } catch (error) {
    getProblemReporter().report('settingsNotSaved', error, 'Theme');
  }
}

/** Applies the saved theme, then saves future changes. Returns a function that stops saving. */
export async function syncColorSchemePreference(): Promise<() => void> {
  try {
    const saved = await getPlatform().settings.read(COLOR_SCHEME_SETTING);
    if (isColorScheme(saved)) useThemeStore.getState().setColorScheme(saved);
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Theme');
  }
  return useThemeStore.subscribe((state, previous) => {
    if (state.colorScheme !== previous.colorScheme) void saveColorScheme(state.colorScheme);
  });
}
