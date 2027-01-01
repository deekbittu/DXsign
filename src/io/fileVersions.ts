// Moves saved versions between the app's version store and .dxh files: Save with versions
// writes them into the file, and opening such a file keeps them on this computer.
import { getPlatform } from '../platform/getPlatform';
import type { DxhFileVersion } from './readDxh';

/** The document's versions in the form Save with versions writes into the file. */
export async function fileVersionsOf(documentId: string): Promise<DxhFileVersion[]> {
  const versions = await getPlatform().versions.list(documentId);
  return versions.map(({ id, name, savedAt, text }) => ({
    id,
    name,
    savedAt,
    document: JSON.parse(text) as Record<string, unknown>,
  }));
}

/** Keeps versions that came inside an opened file, so they can be compared. */
export async function importFileVersions(
  documentId: string,
  versions: readonly DxhFileVersion[],
): Promise<void> {
  const store = getPlatform().versions;
  for (const { id, name, savedAt, document } of versions) {
    await store.save({ id, documentId, name, savedAt, text: JSON.stringify(document) });
  }
}
