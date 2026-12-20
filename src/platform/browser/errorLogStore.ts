// Keeps the most recent problems in IndexedDB so they can be read in Settings → Error log.
// Older entries are removed so the log never grows without limit.
import type { ErrorLogStore } from '../platformAdapter';
import { toPlatformError } from '../platformError';
import type { DxsignDatabase } from './dxsignDatabase';

export const MAX_STORED_ERROR_LOG_ENTRIES = 500;

async function removeOldestEntries(database: DxsignDatabase): Promise<void> {
  const count = await database.errorLog.count();
  const excess = count - MAX_STORED_ERROR_LOG_ENTRIES;
  if (excess <= 0) return;
  const oldestIds = await database.errorLog.orderBy('id').limit(excess).primaryKeys();
  await database.errorLog.bulkDelete(oldestIds);
}

export function createErrorLogStore(database: DxsignDatabase): ErrorLogStore {
  return {
    async add(entry) {
      try {
        await database.errorLog.add({ ...entry });
        await removeOldestEntries(database);
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Saving to the error log');
      }
    },

    async listRecent(limit) {
      try {
        const entries = await database.errorLog.orderBy('id').reverse().limit(limit).toArray();
        return entries.map(({ time, code, message, details }) => ({
          time,
          code,
          message,
          details,
        }));
      } catch (error) {
        throw toPlatformError(error, 'read-failed', 'Reading the error log');
      }
    },

    async clear() {
      try {
        await database.errorLog.clear();
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Clearing the error log');
      }
    },
  };
}
