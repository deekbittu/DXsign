// Autosave: copies unsaved work to browser storage so it survives a crash or a closed tab.
// Only saves when the document changed since the last autosave, and never runs two saves
// at once.
import {
  selectDocument,
  selectHasUnsavedChanges,
  useDocumentStore,
} from '../document/documentStore';
import type { RecoveryStore } from '../platform/platformAdapter';
import { useCurrentFileStore } from './currentFileStore';
import { writeDxh } from './writeDxh';

export const AUTOSAVE_INTERVAL_MS = 30_000;

export interface AutosaveCallbacks {
  onSaved: (savedAt: Date) => void;
  onError: (error: unknown) => void;
}

export interface Autosaver {
  /** Saves now if there are unsaved changes. Resolves to false if saving failed. */
  saveNow: () => Promise<boolean>;
}

export function createAutosaver(
  store: RecoveryStore,
  callbacks: AutosaveCallbacks,
  now: () => Date = () => new Date(),
): Autosaver {
  let lastSavedRevision: number | null = null;
  let running: Promise<boolean> = Promise.resolve(true);

  async function save(): Promise<boolean> {
    const state = useDocumentStore.getState();
    const { revision } = state.history;
    if (!selectHasUnsavedChanges(state) || revision === lastSavedRevision) return true;
    const document = selectDocument(state);
    const savedAt = now();
    try {
      await store.save({
        documentId: document.id,
        documentName: document.name,
        text: writeDxh(document),
        savedAt: savedAt.toISOString(),
        location: useCurrentFileStore.getState().location,
      });
      lastSavedRevision = revision;
      callbacks.onSaved(savedAt);
      return true;
    } catch (error) {
      callbacks.onError(error);
      return false;
    }
  }

  return {
    saveNow: () => {
      running = running.then(save);
      return running;
    },
  };
}
