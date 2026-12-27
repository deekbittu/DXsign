// Checks page commands: adding, renaming, reordering and deleting pages, with undo.
import { sampleDesign } from '../../testing/sampleDesign';
import {
  addPageCommand,
  deletePageCommand,
  movePageCommand,
  nextPageName,
  renamePageCommand,
} from './pageCommands';

describe('page commands', () => {
  it('adds a page with the next free name and undo removes it', () => {
    const { document } = sampleDesign();
    const name = nextPageName(document);
    expect(name).toBe('Page 2');
    const command = addPageCommand({ id: 'page_two', name, childIds: [] });
    const after = command.do(document);
    expect(after.pages.map((page) => page.name)).toEqual(['Page 1', 'Page 2']);
    expect(command.undo(after)).toEqual(document);
  });

  it('renames and reorders pages', () => {
    const { document, pageId } = sampleDesign();
    const withTwo = addPageCommand({ id: 'page_two', name: 'Two', childIds: [] }).do(document);
    const renamed = renamePageCommand(pageId, 'Cover').do(withTwo);
    expect(renamed.pages[0]?.name).toBe('Cover');
    const moved = movePageCommand('page_two', 0).do(renamed);
    expect(moved.pages.map((page) => page.id)).toEqual(['page_two', pageId]);
  });

  it('deletes a page with its layers, but never the last page', () => {
    const { document, pageId } = sampleDesign();
    expect(deletePageCommand(pageId).do(document)).toBe(document);
    const withTwo = addPageCommand({ id: 'page_two', name: 'Two', childIds: [] }).do(document);
    const command = deletePageCommand(pageId);
    const after = command.do(withTwo);
    expect(after.pages.map((page) => page.id)).toEqual(['page_two']);
    expect(Object.keys(after.nodes)).toEqual([]);
    expect(command.undo(after)).toEqual(withTwo);
  });
});
