// Keeps saved versions of documents in IndexedDB, so versions can be compared later
// without making the .dxh file larger.
import type { VersionStore } from '../platformAdapter';
import { toPlatformError } from '../platformError';
import type { DxsignDatabase } from './dxsignDatabase';

export function createVersionStore(database: DxsignDatabase): VersionStore {
  return {
    async list(documentId) {
      try {
        const versions = await database.versions.where('documentId').equals(documentId).toArray();
        return versions.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
      } catch (error) {
        throw toPlatformError(error, 'read-failed', 'Reading saved versions');
      }
    },
    async save(version) {
      try {
        await database.versions.put(version);
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Saving a version');
      }
    },
    async remove(id) {
      try {
        await database.versions.delete(id);
      } catch (error) {
        throw toPlatformError(error, 'write-failed', 'Removing a version');
      }
    },
  };
}
