// Builds the browser version of the platform adapter, choosing the best file access
// the current browser supports.
import type { PlatformAdapter } from '../platformAdapter';
import { createBrowserStorageInfo } from './browserStorageInfo';
import { createFallbackFileAccess } from './fallbackFileAccess';
import { createFileSystemAccess } from './fileSystemAccess';
import { hasFilePickers } from './fileSystemAccessTypes';
import { createOpfsAssetStore } from './opfsAssetStore';

export function createBrowserPlatform(browserWindow: Window = window): PlatformAdapter {
  const storageManager = browserWindow.navigator.storage as StorageManager | undefined;
  const files = hasFilePickers(browserWindow)
    ? createFileSystemAccess(browserWindow)
    : createFallbackFileAccess();
  return {
    name: 'browser',
    files,
    assets: createOpfsAssetStore(browserWindow.navigator.storage),
    storage: createBrowserStorageInfo(storageManager),
  };
}
