// Reports how much browser storage DXH Studio uses and asks the browser to keep it.
import type { StorageInfo } from '../platformAdapter';
import { toPlatformError } from '../platformError';

export function createBrowserStorageInfo(storageManager: StorageManager | undefined): StorageInfo {
  return {
    async getUsage() {
      if (!storageManager) return null;
      try {
        const estimate = await storageManager.estimate();
        if (estimate.usage === undefined || estimate.quota === undefined) return null;
        return { usedBytes: estimate.usage, availableBytes: estimate.quota - estimate.usage };
      } catch (error) {
        throw toPlatformError(error, 'read-failed', 'Measuring storage use');
      }
    },

    async requestPersistence() {
      if (!storageManager) return false;
      try {
        if (await storageManager.persisted()) return true;
        return await storageManager.persist();
      } catch (error) {
        throw toPlatformError(error, 'unsupported', 'Requesting persistent storage');
      }
    },
  };
}
