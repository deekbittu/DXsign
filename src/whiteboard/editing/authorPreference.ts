// Remembers the board author name between visits: loads it at start and saves every change
// on this device (never in files other than on the notes themselves).
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter } from '../../ui/feedback/problems';
import { useBoardStore } from './boardStore';

const AUTHOR_NAME_SETTING = 'boardAuthorName';

async function saveAuthorName(authorName: string): Promise<void> {
  try {
    await getPlatform().settings.write(AUTHOR_NAME_SETTING, authorName);
  } catch (error) {
    getProblemReporter().report('settingsNotSaved', error, 'Your name');
  }
}

/** Applies the saved name, then saves future changes. Returns a function that stops saving. */
export async function syncAuthorNamePreference(): Promise<() => void> {
  try {
    const saved = await getPlatform().settings.read(AUTHOR_NAME_SETTING);
    if (typeof saved === 'string') useBoardStore.getState().setAuthorName(saved);
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Your name');
  }
  return useBoardStore.subscribe((state, previous) => {
    if (state.authorName !== previous.authorName) void saveAuthorName(state.authorName);
  });
}
