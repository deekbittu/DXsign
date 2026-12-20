// Keeps autosaved copies of unsaved work in IndexedDB for crash recovery. Only the most
// recent few documents are kept, so storage use stays bounded.
import type { RecoveryStore } from '../platformAdapter';
import { toPlatformError } from '../platformError';
import type { DxsignDatabase } from './dxsignDatabase';

export const MAX_RECOVERY_SNAPSHOTS = 5;

export function createRecoveryStore(database: DxsignDatabase): RecoveryStore {
  return {
    async save(snapshot) {
      try {
        await database.transaction('rw', database.recovery, async () => {
          await database.recovery.put(snapshot);
          const keys = await database.recovery.orderBy('savedAt').reverse().primaryKeys();
          await database.recovery.bulkDelete(keys.slice(MAX_RECOVERY_SNAPSHOTS));
        });
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Autosaving');
      }
    },
    async latest() {
      try {
        return (await database.recovery.orderBy('savedAt').last()) ?? null;
      } catch (error) {
        throw toPlatformError(error, 'read-failed', 'Reading autosaved work');
      }
    },
    async remove(documentId) {
      try {
        await database.recovery.delete(documentId);
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Removing autosaved work');
      }
    },
    async clear() {
      try {
        await database.recovery.clear();
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Clearing autosaved work');
      }
    },
  };
}
