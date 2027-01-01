// Writes a document as .dxh text: pretty-printed UTF-8 JSON that people and AI tools can
// read and edit, ending with a newline. Save with versions adds the saved versions.
import type { DxhDocument } from '../document/documentModel';
import { messages } from '../ui/messages';
import type { DxhFileVersion } from './readDxh';

const JSON_INDENT_SPACES = 2;

export const DXH_FILE_EXTENSION = '.dxh';
export const DXH_MIME_TYPE = 'application/json';

/** The .dxh text; versions are written after the document only when there are some. */
export function writeDxh(document: DxhDocument, versions: readonly DxhFileVersion[] = []): string {
  const data = versions.length > 0 ? { ...document, versions } : document;
  return `${JSON.stringify(data, null, JSON_INDENT_SPACES)}\n`;
}

/** File name for a document, without characters that file systems reject. */
export function suggestFileName(documentName: string): string {
  const safeName = documentName.replace(/[\\/:*?"<>|]+/g, '-').trim();
  return `${safeName || messages.document.untitledName}${DXH_FILE_EXTENSION}`;
}
