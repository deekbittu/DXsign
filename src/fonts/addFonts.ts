// Adds fonts beyond the bundled ones. Uploaded font files are kept in the browser's private
// storage and loaded at start-up. Fonts on the computer (Chrome and Edge) are listed once
// the user allows it, and a family's files are read only when a layer first uses it.
import { getPlatform } from '../platform/getPlatform';
import type { LocalFont } from '../platform/platformAdapter';
import { addFontData, announceFaces, hasFamily } from '../render/text/fontLibrary';
import { parseStyleName, readFontFileInfo } from './fontFileInfo';
import { useFontStore, type FontFaceInfo } from './fontStore';

/** Local fonts by family, listed but not yet loaded. */
const localCatalog = new Map<string, LocalFont[]>();
const SAFE_NAME = /[^A-Za-z0-9_-]/g;

function storageId(info: FontFaceInfo): string {
  const style = `${String(info.weight)}${info.italic ? 'i' : ''}`;
  return `${info.family}-${style}`.replace(SAFE_NAME, '_');
}

export interface FontFile {
  readonly name: string;
  readonly bytes: Uint8Array;
}

/** Adds font files the user chose. Returns the names of files that weren't fonts. */
export async function uploadFontFiles(files: readonly FontFile[]): Promise<string[]> {
  const rejected: string[] = [];
  const added: FontFaceInfo[] = [];
  for (const file of files) {
    const data = file.bytes.slice().buffer;
    const info = readFontFileInfo(data, 'uploaded');
    if (!info || !addFontData(data, info)) {
      rejected.push(file.name);
      continue;
    }
    added.push(info);
    await getPlatform().fonts.saved.writeAsset(storageId(info), new Blob([data]));
  }
  announceFaces(added);
  return rejected;
}

/** Loads fonts uploaded in earlier visits. */
export async function loadSavedFonts(): Promise<void> {
  const store = getPlatform().fonts.saved;
  const added: FontFaceInfo[] = [];
  for (const id of await store.listAssetIds()) {
    const blob = await store.readAsset(id);
    const data = blob ? await blob.arrayBuffer() : null;
    const info = data ? readFontFileInfo(data, 'uploaded') : null;
    if (data && info && addFontData(data, info)) added.push(info);
  }
  announceFaces(added);
}

export function canUseLocalFonts(): boolean {
  return getPlatform().fonts.queryLocalFonts !== null;
}

/** Lists the computer's fonts in the font pickers. The browser asks permission first. */
export async function listLocalFonts(): Promise<number> {
  const query = getPlatform().fonts.queryLocalFonts;
  if (!query) return 0;
  const fonts = await query();
  const faces: FontFaceInfo[] = [];
  for (const font of fonts) {
    if (hasFamily(font.family)) continue;
    localCatalog.set(font.family, [...(localCatalog.get(font.family) ?? []), font]);
    faces.push({ family: font.family, ...parseStyleName(font.style), source: 'local' });
  }
  announceFaces(faces);
  return localCatalog.size;
}

/** Reads a local family's files the first time a layer uses it. */
export async function ensureFamilyLoaded(family: string): Promise<void> {
  const fonts = localCatalog.get(family);
  if (!fonts) return;
  localCatalog.delete(family);
  for (const font of fonts) {
    const data = await (await font.blob()).arrayBuffer();
    addFontData(data, { family, ...parseStyleName(font.style), source: 'local' });
  }
  useFontStore.getState().markLoaded();
}
