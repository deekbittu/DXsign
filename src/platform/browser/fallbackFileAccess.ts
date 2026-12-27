// File open and save for browsers without the File System Access API (Safari, Firefox):
// opening uses a file input and every save downloads a copy.
import type {
  FileAccess,
  FileLocation,
  FilePickerOptions,
  OpenedBinaryFile,
  OpenedTextFile,
  SaveTextOptions,
} from '../platformAdapter';
import { PlatformError, toPlatformError } from '../platformError';

/** Gives the browser time to start the download before the object URL is released. */
const OBJECT_URL_RELEASE_DELAY_MS = 1000;

/** Saving in place only happens for files DXH Studio itself wrote, which are JSON text. */
const SAVED_FILE_MIME_TYPE = 'application/json';

function pickFile(options: FilePickerOptions): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = options.extensions.join(',');
    input.addEventListener(
      'change',
      () => {
        resolve(input.files?.[0] ?? null);
      },
      { once: true },
    );
    input.addEventListener(
      'cancel',
      () => {
        resolve(null);
      },
      { once: true },
    );
    input.click();
  });
}

async function readPickedFile(file: File): Promise<OpenedTextFile> {
  try {
    const text = await file.text();
    return { name: file.name, text, sizeInBytes: file.size, location: null };
  } catch (error) {
    throw toPlatformError(error, 'read-failed', `Reading ${file.name}`);
  }
}

/** Reads a picked file's bytes; shared with the File System Access version. */
export async function readBinaryFile(file: File): Promise<OpenedBinaryFile> {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return { name: file.name, mimeType: file.type, bytes };
  } catch (error) {
    throw toPlatformError(error, 'read-failed', `Reading ${file.name}`);
  }
}

function downloadText(text: string | Blob, fileName: string, mimeType: string): void {
  const blob = typeof text === 'string' ? new Blob([text], { type: mimeType }) : text;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, OBJECT_URL_RELEASE_DELAY_MS);
}

/** Downloads text or bytes under the suggested name; browsers without file pickers save this way. */
function downloadAs(data: string | Blob, options: SaveTextOptions): Promise<FileLocation> {
  try {
    downloadText(data, options.suggestedName, options.mimeType);
    return Promise.resolve({ kind: 'download', name: options.suggestedName });
  } catch (error) {
    return Promise.reject(toPlatformError(error, 'write-failed', 'Downloading the file'));
  }
}

export function createFallbackFileAccess(): FileAccess {
  return {
    canSaveInPlace: false,

    async openTextFile(options) {
      const file = await pickFile(options);
      return file ? readPickedFile(file) : null;
    },

    async openBinaryFile(options) {
      const file = await pickFile(options);
      return file ? readBinaryFile(file) : null;
    },

    reopenTextFile(location: FileLocation) {
      return Promise.reject(
        new PlatformError('unsupported', `This browser cannot reopen ${location.name} directly`),
      );
    },

    saveTextFile(location: FileLocation, text: string) {
      try {
        downloadText(text, location.name, SAVED_FILE_MIME_TYPE);
        return Promise.resolve();
      } catch (error) {
        return Promise.reject(toPlatformError(error, 'write-failed', `Saving ${location.name}`));
      }
    },

    saveBinaryFileAs: downloadAs,
    saveTextFileAs: downloadAs,
  };
}
