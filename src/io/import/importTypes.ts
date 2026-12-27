// What an import produces: new layers (parents before children, back to front), the
// images they use, and a report of anything that looks different from the original.
// Roots have IMPORT_ROOT as parent; the editor places them on the page.
import type { DxhAsset } from '../../document/documentModel';
import type { DxhNode } from '../../document/nodes/nodeTypes';

export const IMPORT_ROOT = 'import_root';
/** Files larger than this are refused before reading. */
export const MAX_IMPORT_MEGABYTES = 100;
const BYTES_PER_MEGABYTE = 1_048_576;
export const MAX_IMPORT_BYTES = MAX_IMPORT_MEGABYTES * BYTES_PER_MEGABYTE;

export interface ImportResult {
  readonly name: string;
  readonly nodes: readonly DxhNode[];
  readonly assets: readonly DxhAsset[];
  /** Plain-language notes about what changed, for the import report. */
  readonly report: readonly string[];
}

export type ImportKind = 'image' | 'svg' | 'pdf';

const PDF_SIGNATURE = '%PDF-';
const SVG_PATTERN = /<svg[\s>]/i;
/** Enough of the start of a file to recognise SVG text. */
const SNIFF_LENGTH = 4096;

/** What kind of file the bytes are, by their content rather than the name. */
export function detectImportKind(bytes: Uint8Array, imageType: string | null): ImportKind | null {
  if (imageType) return 'image';
  const start = new TextDecoder().decode(bytes.subarray(0, SNIFF_LENGTH));
  if (start.startsWith(PDF_SIGNATURE)) return 'pdf';
  if (SVG_PATTERN.test(start)) return 'svg';
  return null;
}

/** The file name without its extension, used to name the imported layer. */
export function baseName(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}
