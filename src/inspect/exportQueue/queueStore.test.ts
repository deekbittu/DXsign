// Checks the export queue store: no duplicates, removing and clearing, and that each
// document's queue is saved in the app settings and loaded back.
import { vi } from 'vitest';
import { setPlatform } from '../../platform/getPlatform';
import type { PlatformAdapter } from '../../platform/platformAdapter';
import {
  addToQueue,
  clearQueue,
  loadQueue,
  queueSettingKey,
  removeFromQueue,
  useExportQueueStore,
} from './queueStore';

function fakeSettings() {
  const saved = new Map<string, unknown>();
  const settings = {
    read: vi.fn((key: string) => Promise.resolve(saved.get(key))),
    write: vi.fn((key: string, value: unknown) => {
      saved.set(key, value);
      return Promise.resolve();
    }),
  };
  setPlatform({ settings } as unknown as PlatformAdapter);
  return saved;
}

describe('export queue store', () => {
  beforeEach(() => {
    useExportQueueStore.setState({ documentId: null, ids: [] });
  });

  it('adds each layer once, removes and clears', async () => {
    const saved = fakeSettings();
    await loadQueue('doc_a');
    expect(addToQueue(['a', 'b', 'a'])).toBe(2);
    expect(addToQueue(['b', 'c'])).toBe(1);
    expect(useExportQueueStore.getState().ids).toEqual(['a', 'b', 'c']);
    removeFromQueue('b');
    expect(saved.get(queueSettingKey('doc_a'))).toEqual(['a', 'c']);
    clearQueue();
    expect(useExportQueueStore.getState().ids).toEqual([]);
  });

  it('keeps a separate queue for each document', async () => {
    const saved = fakeSettings();
    saved.set(queueSettingKey('doc_b'), ['x']);
    await loadQueue('doc_a');
    addToQueue(['a']);
    await loadQueue('doc_b');
    expect(useExportQueueStore.getState().ids).toEqual(['x']);
    await loadQueue('doc_a');
    expect(useExportQueueStore.getState().ids).toEqual(['a']);
  });
});
