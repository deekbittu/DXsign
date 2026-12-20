// Writes a document as .dxh text: pretty-printed UTF-8 JSON that people and AI tools can
// read and edit, ending with a newline.
import type { DxhDocument } from '../document/documentModel';
import { messages } from '../ui/messages';

const JSON_INDENT_SPACES = 2;

export const DXH_FILE_EXTENSION = '.dxh';
export const DXH_MIME_TYPE = 'application/json';

export function writeDxh(document: DxhDocument): string {
  return `${JSON.stringify(document, null, JSON_INDENT_SPACES)}\n`;
}

/** File name for a document, without characters that file systems reject. */
export function suggestFileName(documentName: string): string {
  const safeName = documentName.replace(/[\\/:*?"<>|]+/g, '-').trim();
  return `${safeName || messages.document.untitledName}${DXH_FILE_EXTENSION}`;
}
