// Checks opening and saving through the File System Access API with stand-in handles.
import { PlatformError } from '../platformError';
import type { WindowWithFilePickers } from './fileSystemAccessTypes';
import { createFileSystemAccess, isHandleFileLocation } from './fileSystemAccess';

const pickerOptions = {
  description: 'DXH Studio design',
  extensions: ['.dxh'],
  mimeType: 'application/json',
};

interface FakeHandleOptions {
  permission?: PermissionState;
  failWrite?: boolean;
}

function createFakeHandle(name: string, contents: string, options: FakeHandleOptions = {}) {
  const written: string[] = [];
  const handle = {
    name,
    getFile: () => Promise.resolve(new File([contents], name)),
    createWritable: () =>
      Promise.resolve({
        write: (text: string) =>
          options.failWrite
            ? Promise.reject(new Error('disk full'))
            : (written.push(text), Promise.resolve()),
        close: () => Promise.resolve(),
      }),
    queryPermission: () => Promise.resolve(options.permission ?? 'granted'),
    requestPermission: () => Promise.resolve(options.permission ?? 'granted'),
  };
  return { handle: handle as unknown as FileSystemFileHandle, written };
}

function abortError(): Error {
  const error = new Error('The user aborted a request.');
  error.name = 'AbortError';
  return error;
}

function createPickers(handle: FileSystemFileHandle | Error): WindowWithFilePickers {
  const pick = () => (handle instanceof Error ? Promise.reject(handle) : Promise.resolve(handle));
  return {
    showOpenFilePicker: () => pick().then((picked) => [picked]),
    showSaveFilePicker: pick,
  };
}

describe('createFileSystemAccess', () => {
  it('opens a file and remembers where it came from', async () => {
    const { handle } = createFakeHandle('Poster.dxh', '{"formatVersion":1}');
    const opened = await createFileSystemAccess(createPickers(handle)).openTextFile(pickerOptions);
    expect(opened?.name).toBe('Poster.dxh');
    expect(opened?.text).toBe('{"formatVersion":1}');
    expect(opened?.location && isHandleFileLocation(opened.location)).toBe(true);
  });

  it('returns null when the user cancels a picker', async () => {
    const files = createFileSystemAccess(createPickers(abortError()));
    expect(await files.openTextFile(pickerOptions)).toBeNull();
    expect(
      await files.saveTextFileAs('{}', { ...pickerOptions, suggestedName: 'a.dxh' }),
    ).toBeNull();
  });

  it('saves as a new file and then saves over it', async () => {
    const { handle, written } = createFakeHandle('Poster.dxh', '');
    const files = createFileSystemAccess(createPickers(handle));
    const location = await files.saveTextFileAs('first', {
      ...pickerOptions,
      suggestedName: 'Poster.dxh',
    });
    expect(location?.name).toBe('Poster.dxh');
    if (!location) throw new Error('Expected a location');
    await files.saveTextFile(location, 'second');
    expect(written).toEqual(['first', 'second']);
  });

  it('reports a refused write permission', async () => {
    const { handle } = createFakeHandle('Locked.dxh', '', { permission: 'denied' });
    const files = createFileSystemAccess(createPickers(handle));
    const save = files.saveTextFile({ kind: 'handle', name: 'Locked.dxh', handle } as never, 'x');
    await expect(save).rejects.toMatchObject({ kind: 'permission-denied' });
  });

  it('reports a failed write as a platform error', async () => {
    const { handle } = createFakeHandle('Full.dxh', '', { failWrite: true });
    const files = createFileSystemAccess(createPickers(handle));
    const save = files.saveTextFileAs('x', { ...pickerOptions, suggestedName: 'Full.dxh' });
    await expect(save).rejects.toBeInstanceOf(PlatformError);
    await expect(save).rejects.toMatchObject({ kind: 'write-failed' });
  });

  it('refuses to save in place to a downloaded copy', async () => {
    const { handle } = createFakeHandle('a.dxh', '');
    const files = createFileSystemAccess(createPickers(handle));
    await expect(
      files.saveTextFile({ kind: 'download', name: 'a.dxh' }, 'x'),
    ).rejects.toMatchObject({
      kind: 'unsupported',
    });
  });
});
