// Rulers along the top and left edges of the canvas, in page units. The selection's
// extent is highlighted so its position can be read at a glance.
import { useEffect, useRef } from 'react';
import { useDocumentStore, selectVisibleDocument } from '../../document/documentStore';
import { pageBounds } from '../../document/geometry/nodeTransform';
import { unionRects, type Rect } from '../../document/geometry/rect';
import { messages } from '../../ui/messages';
import { useThemeStore } from '../../ui/theme/themeStore';
import { useEditorStore } from '../editorStore';
import { drawRuler, RULER_COLORS, RULER_SIZE_PX } from './drawRuler';

export { RULER_SIZE_PX };

function useSelectionBounds(): Rect | null {
  const document = useDocumentStore(selectVisibleDocument);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  return unionRects(
    selectedIds.flatMap((id) => {
      const node = document.nodes[id];
      return node ? [pageBounds(document, node)] : [];
    }),
  );
}

function Ruler({ orientation }: { orientation: 'horizontal' | 'vertical' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const camera = useEditorStore((state) => state.camera);
  const viewport = useEditorStore((state) => state.viewport);
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const selection = useSelectionBounds();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawRuler(canvas, {
      orientation,
      camera,
      viewport,
      selection,
      colors: RULER_COLORS[colorScheme],
    });
  }, [orientation, camera, viewport, selection, colorScheme]);

  const isHorizontal = orientation === 'horizontal';
  return (
    <canvas
      ref={canvasRef}
      aria-label={isHorizontal ? messages.rulers.horizontal : messages.rulers.vertical}
      role="img"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: isHorizontal ? '100%' : RULER_SIZE_PX,
        height: isHorizontal ? RULER_SIZE_PX : '100%',
        pointerEvents: 'none',
      }}
    />
  );
}

export function Rulers() {
  const showRulers = useEditorStore((state) => state.view.showRulers);
  if (!showRulers) return null;
  return (
    <>
      <Ruler orientation="horizontal" />
      <Ruler orientation="vertical" />
    </>
  );
}
