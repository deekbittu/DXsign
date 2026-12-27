// Stores large assets (such as images) in the Origin Private File System, which
// handles big binary files better than IndexedDB. Uploaded fonts use the same store in a
// folder of their own.
import type { AssetStore } from '../platformAdapter';
import { PlatformError, toPlatformError } from '../platformError';

const ASSETS_DIRECTORY_NAME = 'assets';
const SAFE_ASSET_ID = /^[A-Za-z0-9_-]+$/;

type DirectoryGetter = () => Promise<FileSystemDirectoryHandle>;

function assertSafeAssetId(assetId: string): void {
  if (!SAFE_ASSET_ID.test(assetId)) {
    throw new PlatformError('write-failed', `Asset ID "${assetId}" has unsupported characters`);
  }
}

function isNotFound(error: unknown): boolean {
  return error instanceof Error && error.name === 'NotFoundError';
}

/** Opens the assets folder once and reuses it; a failed attempt is retried next time. */
function createDirectoryGetter(storageManager: StorageManager, name: string): DirectoryGetter {
  let directoryPromise: Promise<FileSystemDirectoryHandle> | null = null;
  return () => {
    directoryPromise ??= storageManager
      .getDirectory()
      .then((root) => root.getDirectoryHandle(name, { create: true }))
      .catch((error: unknown) => {
        directoryPromise = null;
        throw toPlatformError(error, 'unsupported', 'Opening the asset folder');
      });
    return directoryPromise;
  };
}

async function writeAsset(getDirectory: DirectoryGetter, assetId: string, data: Blob) {
  assertSafeAssetId(assetId);
  try {
    const fileHandle = await (await getDirectory()).getFileHandle(assetId, { create: true });
    const writable = await fileHandle.createWritable();
    try {
      await writable.write(data);
    } finally {
      await writable.close();
    }
  } catch (error) {
    throw toPlatformError(error, 'write-failed', `Saving asset ${assetId}`);
  }
}

async function readAsset(getDirectory: DirectoryGetter, assetId: string): Promise<Blob | null> {
  assertSafeAssetId(assetId);
  try {
    const fileHandle = await (await getDirectory()).getFileHandle(assetId);
    return await fileHandle.getFile();
  } catch (error) {
    if (isNotFound(error)) return null;
    throw toPlatformError(error, 'read-failed', `Reading asset ${assetId}`);
  }
}

async function deleteAsset(getDirectory: DirectoryGetter, assetId: string): Promise<void> {
  assertSafeAssetId(assetId);
  try {
    await (await getDirectory()).removeEntry(assetId);
  } catch (error) {
    if (isNotFound(error)) return;
    throw toPlatformError(error, 'write-failed', `Removing asset ${assetId}`);
  }
}

async function listAssetIds(getDirectory: DirectoryGetter): Promise<string[]> {
  try {
    const assetIds: string[] = [];
    for await (const name of (await getDirectory()).keys()) assetIds.push(name);
    return assetIds;
  } catch (error) {
    throw toPlatformError(error, 'read-failed', 'Listing assets');
  }
}

/** `directoryName` keeps kinds of files apart, such as images and uploaded fonts. */
export function createOpfsAssetStore(
  storageManager: StorageManager,
  directoryName = ASSETS_DIRECTORY_NAME,
): AssetStore {
  const getDirectory = createDirectoryGetter(storageManager, directoryName);
  return {
    writeAsset: (assetId, data) => writeAsset(getDirectory, assetId, data),
    readAsset: (assetId) => readAsset(getDirectory, assetId),
    deleteAsset: (assetId) => deleteAsset(getDirectory, assetId),
    listAssetIds: () => listAssetIds(getDirectory),
  };
}
