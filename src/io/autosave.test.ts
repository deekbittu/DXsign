// Checks autosave: it saves only changed work, never overlaps saves, and reports failures.
import { renameDocumentCommand } from '../document/commands/renameDocument';
import { createDocument } from '../document/createDocument';
import { useDocumentStore } from '../document/documentStore';
import type { RecoverySnapshot, RecoveryStore } from '../platform/platformAdapter';
import { createAutosaver } from './autosave';

const FIXED_TIME = new Date('2026-12-20T10:00:00.000Z');

function memoryRecovery(failWith?: Error): RecoveryStore & { saved: RecoverySnapshot[] } {
  const saved: RecoverySnapshot[] = [];
  return {
    saved,
    save: (snapshot) => {
      if (failWith) return Promise.reject(failWith);
      saved.push(snapshot);
      return Promise.resolve();
    },
    latest: () => Promise.resolve(saved.at(-1) ?? null),
    remove: () => Promise.resolve(),
    clear: () => Promise.resolve(),
  };
}

describe('createAutosaver', () => {
  beforeEach(() => {
    useDocumentStore.getState().loadDocument(createDocument('Poster'));
  });

  it('does nothing when there are no unsaved changes', async () => {
    const store = memoryRecovery();
    await createAutosaver(store, { onSaved: vi.fn(), onError: vi.fn() }).saveNow();
    expect(store.saved).toHaveLength(0);
  });

  it('saves changed work once per change, as .dxh text', async () => {
    const store = memoryRecovery();
    const onSaved = vi.fn();
    const autosaver = createAutosaver(store, { onSaved, onError: vi.fn() }, () => FIXED_TIME);
    useDocumentStore.getState().execute(renameDocumentCommand('Poster', 'Flyer'));
    await Promise.all([autosaver.saveNow(), autosaver.saveNow()]);
    await autosaver.saveNow();
    expect(store.saved).toHaveLength(1);
    expect(store.saved[0]).toMatchObject({
      documentName: 'Flyer',
      savedAt: FIXED_TIME.toISOString(),
    });
    expect(store.saved[0]?.text).toContain('"name": "Flyer"');
    expect(onSaved).toHaveBeenCalledWith(FIXED_TIME);
  });

  it('reports a failed save and tries again next time', async () => {
    const onError = vi.fn();
    const autosaver = createAutosaver(memoryRecovery(new Error('quota')), {
      onSaved: vi.fn(),
      onError,
    });
    useDocumentStore.getState().execute(renameDocumentCommand('Poster', 'Flyer'));
    expect(await autosaver.saveNow()).toBe(false);
    expect(await autosaver.saveNow()).toBe(false);
    expect(onError).toHaveBeenCalledTimes(2);
  });
});
