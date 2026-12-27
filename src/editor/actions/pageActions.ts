// Page actions for the pages list: switch, add, rename and delete. Each page remembers
// where the view was, so coming back to a page shows the same spot.
import type { Camera } from '../camera/camera';
import { createId } from '../../document/createId';
import {
  addPageCommand,
  deletePageCommand,
  nextPageName,
  renamePageCommand,
} from '../../document/commands/pageCommands';
import type { PageId } from '../../document/documentModel';
import { useEditorStore } from '../editorStore';
import { currentDocument, currentPageId, runCommand } from '../tools/editorContext';
import { zoomToFit } from './viewActions';

const savedCameras = new Map<PageId, Camera>();

export function switchPage(pageId: PageId): void {
  const editor = useEditorStore.getState();
  if (pageId === editor.currentPageId) return;
  if (editor.currentPageId) savedCameras.set(editor.currentPageId, editor.camera);
  editor.setCurrentPage(pageId);
  const camera = savedCameras.get(pageId);
  if (camera) editor.setCamera(camera);
  else zoomToFit();
}

export function addPage(): void {
  const page = { id: createId('page'), name: nextPageName(currentDocument()), childIds: [] };
  runCommand(addPageCommand(page));
  switchPage(page.id);
}

export function renamePage(pageId: PageId, name: string): void {
  const trimmed = name.trim();
  const page = currentDocument().pages.find((candidate) => candidate.id === pageId);
  if (!page || trimmed === '' || trimmed === page.name) return;
  runCommand(renamePageCommand(pageId, trimmed));
}

/** Deletes a page and its layers (not the last page), then shows a neighbouring page. */
export function deletePage(pageId: PageId): void {
  const { pages } = currentDocument();
  if (pages.length <= 1) return;
  const index = pages.findIndex((page) => page.id === pageId);
  const neighbour = pages[index + 1] ?? pages[index - 1];
  if (pageId === currentPageId() && neighbour) switchPage(neighbour.id);
  runCommand(deletePageCommand(pageId));
  savedCameras.delete(pageId);
}
