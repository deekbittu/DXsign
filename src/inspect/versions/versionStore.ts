// Saved versions of the open document, for Compare. They are kept on this computer (the
// platform's version store); Save with versions also copies them into the .dxh file,
// and opening such a file brings them back. This store mirrors the open document's list.
import { create } from 'zustand';
import { createId } from '../../document/createId';
import type { DxhDocument } from '../../document/documentModel';
import { writeDxh } from '../../io/writeDxh';
import { getPlatform } from '../../platform/getPlatform';
import type { SavedVersion } from '../../platform/platformAdapter';

interface VersionState {
  /** The document the list belongs to; null until one is loaded. */
  readonly documentId: string | null;
  /** Newest first. */
  readonly versions: readonly SavedVersion[];
}

export const useVersionStore = create<VersionState>()(() => ({ documentId: null, versions: [] }));

/** Reads the document's versions into the store. */
export async function loadVersions(documentId: string): Promise<void> {
  useVersionStore.setState({ documentId, versions: [] });
  const versions = await getPlatform().versions.list(documentId);
  if (useVersionStore.getState().documentId === documentId) {
    useVersionStore.setState({ versions });
  }
}

/** Saves the document as it is now under a name. Returns the saved version. */
export async function saveVersion(document: DxhDocument, name: string): Promise<SavedVersion> {
  const version: SavedVersion = {
    id: createId('version'),
    documentId: document.id,
    name,
    savedAt: new Date().toISOString(),
    text: writeDxh(document),
  };
  await getPlatform().versions.save(version);
  await loadVersions(document.id);
  return version;
}

export async function removeVersion(version: SavedVersion): Promise<void> {
  await getPlatform().versions.remove(version.id);
  await loadVersions(version.documentId);
}
