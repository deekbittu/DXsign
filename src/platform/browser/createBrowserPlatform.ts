// Builds the browser version of the platform adapter, choosing the best file access
// the current browser supports.
import type { ClipboardAccess, FontAccess, LocalFont, PlatformAdapter } from '../platformAdapter';
import { toPlatformError } from '../platformError';
import { createBrowserStorageInfo } from './browserStorageInfo';
import { openDxsignDatabase } from './dxsignDatabase';
import { createErrorLogStore } from './errorLogStore';
import { createFallbackFileAccess } from './fallbackFileAccess';
import { createFileSystemAccess } from './fileSystemAccess';
import { hasFilePickers } from './fileSystemAccessTypes';
import { createOpfsAssetStore } from './opfsAssetStore';
import { createRecentFilesStore } from './recentFilesStore';
import { createRecoveryStore } from './recoveryStore';
import { createSettingsStore } from './settingsStore';
import { createVersionStore } from './versionStore';

const CLIPBOARD_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function createBrowserClipboard(browserWindow: Window): ClipboardAccess {
  return {
    async writeText(text) {
      try {
        await browserWindow.navigator.clipboard.writeText(text);
      } catch (error) {
        throw toPlatformError(error, 'permission-denied', 'Copying to the clipboard');
      }
    },
    async readText() {
      try {
        return await browserWindow.navigator.clipboard.readText();
      } catch (error) {
        throw toPlatformError(error, 'permission-denied', 'Reading the clipboard');
      }
    },
    async readImage() {
      try {
        for (const item of await browserWindow.navigator.clipboard.read()) {
          const type = item.types.find((candidate) => CLIPBOARD_IMAGE_TYPES.includes(candidate));
          if (type) return await item.getType(type);
        }
        return null;
      } catch (error) {
        throw toPlatformError(error, 'permission-denied', 'Reading the clipboard');
      }
    },
  };
}

/** Chrome and Edge can list the computer's fonts; other browsers can't. */
function localFontQuery(browserWindow: Window): FontAccess['queryLocalFonts'] {
  const query = (browserWindow as Window & { queryLocalFonts?: () => Promise<LocalFont[]> })
    .queryLocalFonts;
  return query ? () => query.call(browserWindow) : null;
}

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
    versions: createVersionStore(database),
    settings: createSettingsStore(database),
    clipboard: createBrowserClipboard(browserWindow),
    fonts: {
      saved: createOpfsAssetStore(browserWindow.navigator.storage, 'fonts'),
      queryLocalFonts: localFontQuery(browserWindow),
    },
  };
}
