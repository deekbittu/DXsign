// Creates a new, empty design or board document with one page.
import { messages } from '../ui/messages';
import { createId } from './createId';
import { DEFAULT_MODE_ID, type VariableSet } from './library/libraryTypes';
import { CURRENT_FORMAT_VERSION, type DocumentType, type DxhDocument } from './documentModel';

export function createDocument(
  name: string = messages.document.untitledName,
  type: DocumentType = 'design',
): DxhDocument {
  const text = messages.document;
  const pageName = type === 'board' ? text.firstBoardPageName : text.firstPageName;
  return {
    formatVersion: CURRENT_FORMAT_VERSION,
    type,
    id: createId('doc'),
    name,
    pages: [{ id: createId('page'), name: pageName, childIds: [] }],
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
