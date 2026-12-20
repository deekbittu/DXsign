// Checks autosave storage against an in-memory IndexedDB.
import 'fake-indexeddb/auto';
import { openDxsignDatabase } from './dxsignDatabase';
import { MAX_RECOVERY_SNAPSHOTS, createRecoveryStore } from './recoveryStore';

function snapshot(index: number) {
  return {
    documentId: `doc_${String(index)}`,
    documentName: `Design ${String(index)}`,
    text: '{}',
    savedAt: `2026-12-20T10:00:${String(index).padStart(2, '0')}Z`,
    location: null,
  };
}

describe('createRecoveryStore', () => {
  let count = 0;
  function freshStore() {
    count += 1;
    return createRecoveryStore(openDxsignDatabase(`dxsign-recovery-test-${String(count)}`));
  }

  it('returns the most recent snapshot and replaces older copies of the same document', async () => {
    const store = freshStore();
    await store.save(snapshot(1));
    await store.save({ ...snapshot(1), documentName: 'Renamed', savedAt: '2026-12-20T10:01:00Z' });
    expect((await store.latest())?.documentName).toBe('Renamed');
  });

  it('keeps only the most recent documents', async () => {
    const store = freshStore();
    for (let index = 0; index < MAX_RECOVERY_SNAPSHOTS + 2; index += 1)
      await store.save(snapshot(index));
    await store.remove(`doc_${String(MAX_RECOVERY_SNAPSHOTS + 1)}`);
    expect((await store.latest())?.documentId).toBe(`doc_${String(MAX_RECOVERY_SNAPSHOTS)}`);
    await store.clear();
    expect(await store.latest()).toBeNull();
  });
});
