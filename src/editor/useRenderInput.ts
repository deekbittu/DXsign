// Gathers everything the renderer draws into one value: the visible document (with any
// drag preview), the page, the camera, theme colors and the editor's marks.
import { useMemo } from 'react';
import { selectVisibleDocument, useDocumentStore } from '../document/documentStore';
import { CANVAS_BACKGROUND_COLORS, OVERLAY_COLORS } from '../render/canvasColors';
import type { RenderInput } from '../render/canvasRenderer';
import type { OverlayState } from '../render/overlays/overlayTypes';
import { useFontStore } from '../fonts/fontStore';
import { useThemeStore } from '../ui/theme/themeStore';
import { useEditorStore } from './editorStore';
import { useTextEditStore } from './text/textEditState';
import { usePointEditStore } from './vector/pointEditState';
import { usePrototypeOverlay } from '../prototype/editing/prototypeMode';
import { useInspectOverlay } from '../inspect/editing/inspectState';

/** The vector open for point editing and the text being typed into, if any. */
function useEditingMarks(): Pick<OverlayState, 'pointEdit' | 'textEdit'> {
  const editedLayerId = usePointEditStore((state) => state.layerId);
  const selectedPoint = usePointEditStore((state) => state.selected);
  const editedText = useTextEditStore((state) => state.original);
  const textSelection = useTextEditStore((state) => state.selection);
  return useMemo(
    () => ({
      pointEdit: editedLayerId ? { layerId: editedLayerId, selected: selectedPoint } : null,
      textEdit: editedText ? { layerId: editedText.id, selection: textSelection } : null,
    }),
    [editedLayerId, selectedPoint, editedText, textSelection],
  );
}

/** The editor's marks drawn over the design: selection, hover, guides, grids, points. */
function useOverlayState(): OverlayState {
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const hoveredId = useEditorStore((state) => state.hoveredId);
  const marquee = useEditorStore((state) => state.marquee);
  const guides = useEditorStore((state) => state.guides);
  const view = useEditorStore((state) => state.view);
  const editing = useEditingMarks();
  const prototype = usePrototypeOverlay();
  const inspect = useInspectOverlay();
  return useMemo(
    () => ({
      selectedIds,
      hoveredId,
      marquee,
      guides,
      view,
      colors: OVERLAY_COLORS[colorScheme],
      ...editing,
      prototype,
      inspect,
    }),
    [colorScheme, selectedIds, hoveredId, marquee, guides, view, editing, prototype, inspect],
  );
}

export function useRenderInput(): RenderInput | null {
  const document = useDocumentStore(selectVisibleDocument);
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const camera = useEditorStore((state) => state.camera);
  const currentPageId = useEditorStore((state) => state.currentPageId);
  const overlay = useOverlayState();
  const fontsVersion = useFontStore((state) => state.version);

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
      fontsVersion,
    };
  }, [document, currentPageId, camera, colorScheme, overlay, fontsVersion]);
}
