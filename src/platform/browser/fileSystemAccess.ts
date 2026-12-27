// File open and save using the File System Access API (Chrome and Edge), which can
// save back to the same file the user opened.
import type {
  FileAccess,
  FileLocation,
  FilePickerOptions,
  OpenedBinaryFile,
  OpenedTextFile,
  SaveTextOptions,
} from '../platformAdapter';
import { readBinaryFile } from './fallbackFileAccess';
import { PlatformError, isUserCancellation, toPlatformError } from '../platformError';
import {
  hasHandlePermissions,
  type PickerAcceptType,
  type WindowWithFilePickers,
} from './fileSystemAccessTypes';

/** A file location backed by a handle. Plain data so it can be stored in IndexedDB. */
export interface HandleFileLocation extends FileLocation {
  readonly kind: 'handle';
  readonly handle: FileSystemFileHandle;
}

export function isHandleFileLocation(location: FileLocation): location is HandleFileLocation {
  return location.kind === 'handle' && 'handle' in location;
}

function toAcceptTypes(options: FilePickerOptions): PickerAcceptType[] {
  return [
    { description: options.description, accept: { [options.mimeType]: [...options.extensions] } },
  ];
}

function toLocation(handle: FileSystemFileHandle): HandleFileLocation {
  return { kind: 'handle', name: handle.name, handle };
}

async function ensurePermission(
  handle: FileSystemFileHandle,
  mode: 'read' | 'readwrite',
): Promise<void> {
  if (!hasHandlePermissions(handle)) return;
  const descriptor = { mode } as const;
  if ((await handle.queryPermission(descriptor)) === 'granted') return;
  if ((await handle.requestPermission(descriptor)) === 'granted') return;
  throw new PlatformError('permission-denied', `Permission (${mode}) refused for ${handle.name}`);
}

async function writeToHandle(handle: FileSystemFileHandle, text: string | Blob): Promise<void> {
  try {
    await ensurePermission(handle, 'readwrite');
    const writable = await handle.createWritable();
    try {
      await writable.write(text);
    } finally {
      await writable.close();
    }
  } catch (error) {
    throw toPlatformError(error, 'write-failed', `Saving ${handle.name}`);
  }
}

async function readHandle(handle: FileSystemFileHandle): Promise<OpenedTextFile> {
  try {
    const file = await handle.getFile();
    const text = await file.text();
    return { name: file.name, text, sizeInBytes: file.size, location: toLocation(handle) };
  } catch (error) {
    throw toPlatformError(error, 'read-failed', `Reading ${handle.name}`);
  }
}

async function openWithPicker(
  pickers: WindowWithFilePickers,
  options: FilePickerOptions,
): Promise<OpenedTextFile | null> {
  let handles: FileSystemFileHandle[];
  try {
    handles = await pickers.showOpenFilePicker({ types: toAcceptTypes(options) });
  } catch (error) {
    if (isUserCancellation(error)) return null;
    throw toPlatformError(error, 'read-failed', 'Opening the file picker');
  }
  const [handle] = handles;
  return handle ? readHandle(handle) : null;
}

async function openBinaryWithPicker(
  pickers: WindowWithFilePickers,
  options: FilePickerOptions,
): Promise<OpenedBinaryFile | null> {
  let handles: FileSystemFileHandle[];
  try {
    handles = await pickers.showOpenFilePicker({ types: toAcceptTypes(options) });
  } catch (error) {
    if (isUserCancellation(error)) return null;
    throw toPlatformError(error, 'read-failed', 'Opening the file picker');
  }
  const [handle] = handles;
  if (!handle) return null;
  try {
    return await readBinaryFile(await handle.getFile());
  } catch (error) {
    throw toPlatformError(error, 'read-failed', `Reading ${handle.name}`);
  }
}

async function saveAsWithPicker(
  pickers: WindowWithFilePickers,
  text: string | Blob,
  options: SaveTextOptions,
): Promise<HandleFileLocation | null> {
  let handle: FileSystemFileHandle;
  try {
    handle = await pickers.showSaveFilePicker({
      suggestedName: options.suggestedName,
      types: toAcceptTypes(options),
    });
  } catch (error) {
    if (isUserCancellation(error)) return null;
    throw toPlatformError(error, 'write-failed', 'Opening the save dialog');
  }
  await writeToHandle(handle, text);
  return toLocation(handle);
}

export function createFileSystemAccess(pickers: WindowWithFilePickers): FileAccess {
  return {
    canSaveInPlace: true,

    openTextFile: (options) => openWithPicker(pickers, options),
    openBinaryFile: (options) => openBinaryWithPicker(pickers, options),

    reopenTextFile(location) {
      if (!isHandleFileLocation(location)) {
        return Promise.reject(
          new PlatformError('unsupported', `Cannot reopen ${location.name} without a handle`),
        );
      }
      return reopenHandleLocation(location);
    },

    async saveTextFile(location, text) {
      if (!isHandleFileLocation(location)) {
        throw new PlatformError('unsupported', `Cannot save in place to ${location.name}`);
      }
      await writeToHandle(location.handle, text);
    },

    saveTextFileAs: (text, options) => saveAsWithPicker(pickers, text, options),
    saveBinaryFileAs: (data, options) => saveAsWithPicker(pickers, data, options),
  };
}

/** Reads a file again from a stored location, for example a recent file. */
export async function reopenHandleLocation(location: HandleFileLocation): Promise<OpenedTextFile> {
  try {
    await ensurePermission(location.handle, 'read');
  } catch (error) {
    throw toPlatformError(error, 'permission-denied', `Reopening ${location.name}`);
  }
  return readHandle(location.handle);
}
