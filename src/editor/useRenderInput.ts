// Gathers everything the renderer draws into one value: the visible document (with any
// drag preview), the page, the camera, theme colors and the editor's marks.
import { useMemo } from 'react';
import { selectVisibleDocument, useDocumentStore } from '../document/documentStore';
import { CANVAS_BACKGROUND_COLORS, OVERLAY_COLORS } from '../render/canvasColors';
import type { RenderInput } from '../render/canvasRenderer';
import type { OverlayState } from '../render/overlays/overlayTypes';
import { useThemeStore } from '../ui/theme/themeStore';
import { useEditorStore } from './editorStore';
import { usePointEditStore } from './vector/pointEditState';

/** The editor's marks drawn over the design: selection, hover, guides, grids, points. */
function useOverlayState(): OverlayState {
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const hoveredId = useEditorStore((state) => state.hoveredId);
  const marquee = useEditorStore((state) => state.marquee);
  const guides = useEditorStore((state) => state.guides);
  const view = useEditorStore((state) => state.view);
  const editedLayerId = usePointEditStore((state) => state.layerId);
  const selectedPoint = usePointEditStore((state) => state.selected);
  return useMemo(
    () => ({
      selectedIds,
      hoveredId,
      marquee,
      guides,
      view,
      colors: OVERLAY_COLORS[colorScheme],
      pointEdit: editedLayerId ? { layerId: editedLayerId, selected: selectedPoint } : null,
    }),
    [colorScheme, selectedIds, hoveredId, marquee, guides, view, editedLayerId, selectedPoint],
  );
}

export function useRenderInput(): RenderInput | null {
  const document = useDocumentStore(selectVisibleDocument);
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const camera = useEditorStore((state) => state.camera);
  const currentPageId = useEditorStore((state) => state.currentPageId);
  const overlay = useOverlayState();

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
      overlay,
    };
  }, [document, currentPageId, camera, colorScheme, overlay]);
}
