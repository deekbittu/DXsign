// Checks the asset store against an in-memory stand-in for the Origin Private File System.
import { createOpfsAssetStore } from './opfsAssetStore';

function notFoundError(): Error {
  const error = new Error('Not found');
  error.name = 'NotFoundError';
  return error;
}

function createMemoryDirectory() {
  const files = new Map<string, Blob>();
  const fileHandle = (name: string) => ({
    getFile: () => Promise.resolve(files.get(name)),
    createWritable: () =>
      Promise.resolve({
        write: (data: Blob) => {
          files.set(name, data);
          return Promise.resolve();
        },
        close: () => Promise.resolve(),
      }),
  });
  const directory = {
    getFileHandle: (name: string, options?: { create?: boolean }) =>
      files.has(name) || options?.create
        ? Promise.resolve(fileHandle(name))
        : Promise.reject(notFoundError()),
    removeEntry: (name: string) =>
      files.delete(name) ? Promise.resolve() : Promise.reject(notFoundError()),
    keys: async function* () {
      for (const name of files.keys()) yield await Promise.resolve(name);
    },
  };
  const root = { getDirectoryHandle: () => Promise.resolve(directory) };
  return { getDirectory: () => Promise.resolve(root) } as unknown as StorageManager;
}

describe('createOpfsAssetStore', () => {
  it('writes, lists, reads and deletes an asset', async () => {
    const assets = createOpfsAssetStore(createMemoryDirectory());
    await assets.writeAsset('image_1', new Blob(['pixels']));
    expect(await assets.listAssetIds()).toEqual(['image_1']);
    expect(await (await assets.readAsset('image_1'))?.text()).toBe('pixels');
    await assets.deleteAsset('image_1');
    expect(await assets.readAsset('image_1')).toBeNull();
  });

  it('treats deleting a missing asset as done', async () => {
    const assets = createOpfsAssetStore(createMemoryDirectory());
    await expect(assets.deleteAsset('missing')).resolves.toBeUndefined();
  });

  it('rejects asset IDs that could escape the assets folder', async () => {
    const assets = createOpfsAssetStore(createMemoryDirectory());
    await expect(assets.writeAsset('../secret', new Blob())).rejects.toMatchObject({
      kind: 'write-failed',
    });
  });

  it('reports when the browser has no private file system', async () => {
    const storage = {
      getDirectory: () => Promise.reject(new Error('OPFS unavailable')),
    } as unknown as StorageManager;
    await expect(createOpfsAssetStore(storage).listAssetIds()).rejects.toMatchObject({
      kind: 'unsupported',
    });
  });
});
