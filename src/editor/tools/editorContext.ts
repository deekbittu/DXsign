// Shortcuts for tools to read the current document, page and scene, and to change them
// only through commands or the drag preview.
import type { DxhDocument } from '../../document/documentModel';
import type { Command } from '../../document/commands/command';
import { useDocumentStore } from '../../document/documentStore';
import { currentScene } from '../../render/scene/currentScene';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import { useEditorStore } from '../editorStore';

export function currentDocument(): DxhDocument {
  return useDocumentStore.getState().history.document;
}

export function currentPageId(): string {
  const document = currentDocument();
  const pageId = useEditorStore.getState().currentPageId;
  return document.pages.some((page) => page.id === pageId)
    ? (pageId ?? '')
    : (document.pages[0]?.id ?? '');
}

/** The scene index, up to date with the saved document (not a drag preview). */
export function syncedScene(): SceneIndex {
  currentScene.sync(currentDocument(), currentPageId());
  return currentScene;
}

export function showPreview(document: DxhDocument | null): void {
  useDocumentStore.getState().setPreview(document);
}

export function runCommand(command: Command): void {
  useDocumentStore.getState().execute(command);
}
