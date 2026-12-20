// Gathers everything the renderer draws into one value: the visible document (with any
// drag preview), the page, the camera, theme colors and the editor's marks.
import { useMemo } from 'react';
import { selectVisibleDocument, useDocumentStore } from '../document/documentStore';
import { CANVAS_BACKGROUND_COLORS, OVERLAY_COLORS } from '../render/canvasColors';
import type { RenderInput } from '../render/canvasRenderer';
import { useThemeStore } from '../ui/theme/themeStore';
import { useEditorStore } from './editorStore';

export function useRenderInput(): RenderInput | null {
  const document = useDocumentStore(selectVisibleDocument);
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const camera = useEditorStore((state) => state.camera);
  const currentPageId = useEditorStore((state) => state.currentPageId);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const hoveredId = useEditorStore((state) => state.hoveredId);
  const marquee = useEditorStore((state) => state.marquee);
  const guides = useEditorStore((state) => state.guides);
  const view = useEditorStore((state) => state.view);

  return useMemo(() => {
    const pageId = document.pages.some((page) => page.id === currentPageId)
      ? currentPageId
      : document.pages[0]?.id;
    if (!pageId) return null;
    return {
      document,
      pageId,
      camera,
      backgroundColor: CANVAS_BACKGROUND_COLORS[colorScheme],
      overlay: {
        selectedIds,
        hoveredId,
        marquee,
        guides,
        view,
        colors: OVERLAY_COLORS[colorScheme],
      },
    };
  }, [document, currentPageId, camera, colorScheme, selectedIds, hoveredId, marquee, guides, view]);
}
