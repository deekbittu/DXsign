// Starts each opened or new document with a fresh view: its first page, nothing selected,
// and every layer in sight (zoom to fit) as soon as the canvas has a size.
import { useEffect, useRef } from 'react';
import { useDocumentStore } from '../document/documentStore';
import { zoomToFit } from './actions/viewActions';
import { useEditorStore } from './editorStore';

export function useDocumentView(): void {
  const loadCount = useDocumentStore((state) => state.loadCount);
  const hasViewport = useEditorStore((state) => state.viewport.width > 0);
  const fittedLoad = useRef(-1);

  useEffect(() => {
    const firstPageId = useDocumentStore.getState().history.document.pages[0]?.id ?? '';
    useEditorStore.getState().reset(firstPageId);
  }, [loadCount]);

  useEffect(() => {
    if (!hasViewport || fittedLoad.current === loadCount) return;
    fittedLoad.current = loadCount;
    zoomToFit();
  }, [hasViewport, loadCount]);
}
