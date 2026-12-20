// Saves small user preferences (such as the color theme) in IndexedDB.
import type { SettingsStore } from '../platformAdapter';
import { toPlatformError } from '../platformError';
import type { DxsignDatabase } from './dxsignDatabase';

export function createSettingsStore(database: DxsignDatabase): SettingsStore {
  return {
    async read(key) {
      try {
        return (await database.settings.get(key))?.value;
      } catch (error) {
        throw toPlatformError(error, 'read-failed', `Reading setting ${key}`);
      }
    },
    async write(key, value) {
      try {
        await database.settings.put({ key, value });
      } catch (error) {
        throw toPlatformError(error, 'write-failed', `Saving setting ${key}`);
      }
    },
  };
}
