// Creates stable, URL-safe IDs for documents, pages, layers and assets.
import { nanoid } from 'nanoid';

const ID_LENGTH = 16;

export type IdPrefix =
  'doc' | 'page' | 'node' | 'asset' | 'style' | 'var' | 'mode' | 'link' | 'flow' | 'version';

/** IDs start with their kind (for example "page_") so a .dxh file is easy to read. */
export function createId(prefix: IdPrefix): string {
  return `${prefix}_${nanoid(ID_LENGTH)}`;
}
