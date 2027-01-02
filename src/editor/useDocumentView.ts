// Starts each opened or new document with a fresh view: its first page, nothing selected,
// and every layer in sight (zoom to fit) as soon as the canvas has a size. After any
// change (undo included), it drops selected layers that no longer exist and leaves a page
// that was deleted. Boards always open in Design mode, since they have no other mode.
import { useEffect, useRef } from 'react';
import type { DxhDocument } from '../document/documentModel';
import { useDocumentStore } from '../document/documentStore';
import { pageIdOf } from '../document/geometry/nodeTransform';
import { zoomToFit } from './actions/viewActions';
import { useEditorStore } from './editorStore';
import { setEditorMode } from '../prototype/editing/prototypeMode';

function keepEditorInStep(document: DxhDocument): void {
  const editor = useEditorStore.getState();
  const pageId = editor.currentPageId;
  if (pageId !== null && !document.pages.some((page) => page.id === pageId)) {
    editor.setCurrentPage(document.pages[0]?.id ?? '');
    return;
  }
  const kept = editor.selectedIds.filter((id) => {
    const node = document.nodes[id];
    return node !== undefined && pageIdOf(document, node) === pageId;
  });
  if (kept.length !== editor.selectedIds.length) editor.select(kept);
}

export function useDocumentView(): void {
  const loadCount = useDocumentStore((state) => state.loadCount);
  const hasViewport = useEditorStore((state) => state.viewport.width > 0);
  const fittedLoad = useRef(-1);

  useEffect(() => {
    const { document } = useDocumentStore.getState().history;
    useEditorStore.getState().reset(document.pages[0]?.id ?? '');
    if (document.type === 'board') setEditorMode('design');
  }, [loadCount]);

  useEffect(
    () =>
      useDocumentStore.subscribe((state, previous) => {
        if (state.history.document !== previous.history.document) {
          keepEditorInStep(state.history.document);
        }
      }),
    [],
  );

  useEffect(() => {
    if (!hasViewport || fittedLoad.current === loadCount) return;
    fittedLoad.current = loadCount;
    zoomToFit();
  }, [hasViewport, loadCount]);
}
