// Checks that a new document is plain, serializable data with one empty page.
import { CURRENT_FORMAT_VERSION } from './documentModel';
import { createDocument } from './createDocument';
import { messages } from '../ui/messages';

describe('createDocument', () => {
  it('creates an untitled design with one empty page', () => {
    const document = createDocument();
    expect(document).toMatchObject({
      formatVersion: CURRENT_FORMAT_VERSION,
      type: 'design',
      name: messages.document.untitledName,
      nodes: {},
      assets: {},
    });
    expect(document.pages).toHaveLength(1);
    expect(document.pages[0]?.name).toBe(messages.document.firstPageName);
    expect(document.id).toMatch(/^doc_[A-Za-z0-9_-]{16}$/);
  });

  it('creates a board with one page named Board', () => {
    const document = createDocument(messages.document.untitledBoardName, 'board');
    expect(document.type).toBe('board');
    expect(document.name).toBe(messages.document.untitledBoardName);
    expect(document.pages[0]?.name).toBe(messages.document.firstBoardPageName);
  });

  it('survives a JSON round trip unchanged', () => {
    const document = createDocument('Poster');
    expect(JSON.parse(JSON.stringify(document))).toEqual(document);
  });

  it('gives every document and page a different ID', () => {
    const first = createDocument();
    const second = createDocument();
    expect(first.id).not.toBe(second.id);
    expect(first.pages[0]?.id).not.toBe(second.pages[0]?.id);
  });
});
