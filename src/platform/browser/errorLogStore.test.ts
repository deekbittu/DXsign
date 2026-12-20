// Checks the saved error log against an in-memory IndexedDB.
import 'fake-indexeddb/auto';
import { openDxsignDatabase } from './dxsignDatabase';
import { MAX_STORED_ERROR_LOG_ENTRIES, createErrorLogStore } from './errorLogStore';

function entry(index: number) {
  return {
    time: `2026-12-20T10:00:${String(index).padStart(2, '0')}Z`,
    code: 'DXH-APP-001',
    message: `m${String(index)}`,
    details: '',
  };
}

describe('createErrorLogStore', () => {
  let databaseCount = 0;
  function freshStore() {
    databaseCount += 1;
    return createErrorLogStore(openDxsignDatabase(`dxsign-test-${String(databaseCount)}`));
  }

  it('lists entries newest first', async () => {
    const store = freshStore();
    await store.add(entry(1));
    await store.add(entry(2));
    expect((await store.listRecent(10)).map((saved) => saved.message)).toEqual(['m2', 'm1']);
  });

  it('removes the oldest entries beyond the limit', async () => {
    const store = freshStore();
    for (let index = 0; index < MAX_STORED_ERROR_LOG_ENTRIES + 3; index += 1) {
      await store.add(entry(index));
    }
    const all = await store.listRecent(MAX_STORED_ERROR_LOG_ENTRIES * 2);
    expect(all).toHaveLength(MAX_STORED_ERROR_LOG_ENTRIES);
    expect(all.at(-1)?.message).toBe('m3');
  });

  it('clears the log', async () => {
    const store = freshStore();
    await store.add(entry(1));
    await store.clear();
    expect(await store.listRecent(10)).toEqual([]);
  });
});
