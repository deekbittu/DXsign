// Checks saved-version storage against an in-memory IndexedDB.
import 'fake-indexeddb/auto';
import { openDxsignDatabase } from './dxsignDatabase';
import { createVersionStore } from './versionStore';

function version(id: string, documentId: string, second: number) {
  return {
    id,
    documentId,
    name: `Version ${id}`,
    savedAt: `2027-01-02T10:00:${String(second).padStart(2, '0')}Z`,
    text: '{}',
  };
}

describe('createVersionStore', () => {
  it('lists a document’s versions newest first, replaces and removes them', async () => {
    const store = createVersionStore(openDxsignDatabase('dxsign-versions-test'));
    await store.save(version('a', 'doc_1', 1));
    await store.save(version('b', 'doc_1', 2));
    await store.save(version('c', 'doc_2', 3));
    expect((await store.list('doc_1')).map((saved) => saved.id)).toEqual(['b', 'a']);
    await store.save({ ...version('a', 'doc_1', 1), name: 'Renamed' });
    await store.remove('b');
    expect(await store.list('doc_1')).toEqual([{ ...version('a', 'doc_1', 1), name: 'Renamed' }]);
  });
});
