// Creates a new, empty design document with one page.
import { messages } from '../ui/messages';
import { createId } from './createId';
import { DEFAULT_MODE_ID, type VariableSet } from './library/libraryTypes';
import { CURRENT_FORMAT_VERSION, type DxhDocument } from './documentModel';

export function createDocument(name: string = messages.document.untitledName): DxhDocument {
  return {
    formatVersion: CURRENT_FORMAT_VERSION,
    type: 'design',
    id: createId('doc'),
    name,
    pages: [{ id: createId('page'), name: messages.document.firstPageName, childIds: [] }],
    nodes: {},
    assets: {},
    styles: {},
    variables: emptyVariableSet(),
  };
}

/** No variables yet, and one mode named Default. */
export function emptyVariableSet(): VariableSet {
  return { modes: [{ id: DEFAULT_MODE_ID, name: messages.library.defaultMode }], variables: {} };
}
