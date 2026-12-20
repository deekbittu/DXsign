// Checks storage usage reporting and persistence requests.
import { createBrowserStorageInfo } from './browserStorageInfo';

function fakeStorageManager(overrides: Partial<StorageManager>): StorageManager {
  return overrides as StorageManager;
}

describe('createBrowserStorageInfo', () => {
  it('reports used and available bytes', async () => {
    const storage = createBrowserStorageInfo(
      fakeStorageManager({ estimate: () => Promise.resolve({ usage: 300, quota: 1000 }) }),
    );
    expect(await storage.getUsage()).toEqual({ usedBytes: 300, availableBytes: 700 });
  });

  it('returns null when the browser cannot measure storage', async () => {
    expect(await createBrowserStorageInfo(undefined).getUsage()).toBeNull();
    const storage = createBrowserStorageInfo(
      fakeStorageManager({ estimate: () => Promise.resolve({}) }),
    );
    expect(await storage.getUsage()).toBeNull();
  });

  it('asks for persistence only when not already persistent', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    const storage = createBrowserStorageInfo(
      fakeStorageManager({ persisted: () => Promise.resolve(false), persist }),
    );
    expect(await storage.requestPersistence()).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
  });

  it('wraps failures in a platform error', async () => {
    const storage = createBrowserStorageInfo(
      fakeStorageManager({ estimate: () => Promise.reject(new Error('blocked')) }),
    );
    await expect(storage.getUsage()).rejects.toMatchObject({ kind: 'read-failed' });
  });
});
