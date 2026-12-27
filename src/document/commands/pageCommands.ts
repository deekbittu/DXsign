// Commands for pages: add, rename, delete and reorder. Deleting a page deletes its layers;
// the last page can't be deleted.
import { messages } from '../../ui/messages';
import type { DxhDocument, DxhPage, PageId } from '../documentModel';
import { withoutNodes } from '../nodes/nodeRecords';
import { subtreeIds } from '../nodes/nodeTree';
import type { Command } from './command';
import { editCommand } from './editCommand';

/** A name such as "Page 3" that no page uses yet. */
export function nextPageName(document: DxhDocument): string {
  const used = new Set(document.pages.map((page) => page.name));
  let number = document.pages.length + 1;
  while (used.has(messages.layers.defaultNames.page(number))) number += 1;
  return messages.layers.defaultNames.page(number);
}

export function addPageCommand(page: DxhPage): Command {
  return editCommand(messages.commands.addPage, (document) => ({
    ...document,
    pages: [...document.pages, page],
  }));
}

export function renamePageCommand(pageId: PageId, name: string): Command {
  return editCommand(messages.commands.renamePage, (document) => ({
    ...document,
    pages: document.pages.map((page) => (page.id === pageId ? { ...page, name } : page)),
  }));
}

export function deletePage(document: DxhDocument, pageId: PageId): DxhDocument {
  const page = document.pages.find((candidate) => candidate.id === pageId);
  if (!page || document.pages.length <= 1) return document;
  const ids = page.childIds.flatMap((id) => subtreeIds(document, id));
  return {
    ...document,
    pages: document.pages.filter((candidate) => candidate.id !== pageId),
    nodes: withoutNodes(document.nodes, ids),
  };
}

export function deletePageCommand(pageId: PageId): Command {
  return editCommand(messages.commands.deletePage, (document) => deletePage(document, pageId));
}

/** Moves a page to `index` in the page list. */
export function movePageCommand(pageId: PageId, index: number): Command {
  return editCommand(messages.commands.movePage, (document) => {
    const page = document.pages.find((candidate) => candidate.id === pageId);
    if (!page) return document;
    const pages = document.pages.filter((candidate) => candidate.id !== pageId);
    pages.splice(Math.min(Math.max(index, 0), pages.length), 0, page);
    return { ...document, pages };
  });
}
