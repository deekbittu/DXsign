// Remembers recently opened and saved files so they can be reopened from the start screen.
// Only files the browser can reopen directly (Chrome and Edge file handles) are kept, and
// only the most recent ones, so the list never grows without limit.
import type { FileLocation, RecentFile, RecentFilesStore } from '../platformAdapter';
import { toPlatformError } from '../platformError';
import type { DxsignDatabase, StoredRecentFile } from './dxsignDatabase';
import { isHandleFileLocation, type HandleFileLocation } from './fileSystemAccess';

export const MAX_RECENT_FILES = 20;

async function findSameFile(
  database: DxsignDatabase,
  location: HandleFileLocation,
): Promise<StoredRecentFile | undefined> {
  for (const entry of await database.recentFiles.toArray()) {
    if (await entry.location.handle.isSameEntry(location.handle)) return entry;
  }
  return undefined;
}

async function removeOldest(database: DxsignDatabase): Promise<void> {
  const ids = await database.recentFiles.orderBy('openedAt').reverse().primaryKeys();
  await database.recentFiles.bulkDelete(ids.slice(MAX_RECENT_FILES));
}

async function remember(database: DxsignDatabase, location: FileLocation, openedAt: string) {
  if (!isHandleFileLocation(location)) return;
  // Comparing handles is not an IndexedDB operation, so it must finish before the
  // transaction starts; otherwise IndexedDB commits the transaction early.
  const existing = await findSameFile(database, location);
  await database.transaction('rw', database.recentFiles, async () => {
    if (existing?.id !== undefined) await database.recentFiles.delete(existing.id);
    await database.recentFiles.add({ name: location.name, openedAt, location });
    await removeOldest(database);
  });
}

export function createRecentFilesStore(database: DxsignDatabase): RecentFilesStore {
  return {
    async list() {
      try {
        const entries = await database.recentFiles.orderBy('openedAt').reverse().toArray();
        return entries.flatMap((entry): RecentFile[] =>
          entry.id === undefined ? [] : [{ ...entry, id: entry.id }],
        );
      } catch (error) {
        throw toPlatformError(error, 'read-failed', 'Reading recent files');
      }
    },
    async remember(location, openedAt) {
      try {
        await remember(database, location, openedAt);
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Saving recent files');
      }
    },
    async clear() {
      try {
        await database.recentFiles.clear();
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Clearing recent files');
      }
    },
    async remove(id) {
      try {
        await database.recentFiles.delete(id);
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Removing a recent file');
      }
    },
  };
}
