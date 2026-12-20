// Builds the browser version of the platform adapter, choosing the best file access
// the current browser supports.
import type { PlatformAdapter } from '../platformAdapter';
import { createBrowserStorageInfo } from './browserStorageInfo';
import { openDxsignDatabase } from './dxsignDatabase';
import { createErrorLogStore } from './errorLogStore';
import { createFallbackFileAccess } from './fallbackFileAccess';
import { createFileSystemAccess } from './fileSystemAccess';
import { hasFilePickers } from './fileSystemAccessTypes';
import { createOpfsAssetStore } from './opfsAssetStore';
import { createRecentFilesStore } from './recentFilesStore';
import { createRecoveryStore } from './recoveryStore';

export function createBrowserPlatform(browserWindow: Window = window): PlatformAdapter {
  const storageManager = browserWindow.navigator.storage as StorageManager | undefined;
  const files = hasFilePickers(browserWindow)
    ? createFileSystemAccess(browserWindow)
    : createFallbackFileAccess();
  const database = openDxsignDatabase();
  return {
    name: 'browser',
    files,
    assets: createOpfsAssetStore(browserWindow.navigator.storage),
    storage: createBrowserStorageInfo(storageManager),
    errorLog: createErrorLogStore(database),
    recentFiles: createRecentFilesStore(database),
    recovery: createRecoveryStore(database),
  };
}
