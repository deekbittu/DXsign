// Connects a <canvas> element to a CanvasRenderer: loads CanvasKit and the interface font,
// keeps the drawing buffer sized to the element, and cleans up the GPU context and
// observer on unmount. Reports the canvas size so the editor knows the visible area.
import { useEffect, useState, type RefObject } from 'react';
import { CanvasRenderer } from '../render/canvasRenderer';
import { loadRenderResources } from '../render/loadRenderResources';
import { getProblemReporter } from '../ui/feedback/problems';
import { useEditorStore } from './editorStore';

export type CanvasStatus =
  | { state: 'loading' }
  | { state: 'ready'; renderer: CanvasRenderer }
  | { state: 'failed'; details: string };

function observeSize(canvas: HTMLCanvasElement, renderer: CanvasRenderer): ResizeObserver {
  const observer = new ResizeObserver(([entry]) => {
    if (!entry) return;
    const { width, height } = entry.contentRect;
    useEditorStore.getState().setViewport({ width, height });
    renderer.resize({ cssWidth: width, cssHeight: height, pixelRatio: window.devicePixelRatio });
  });
  observer.observe(canvas);
  return observer;
}

export function useCanvasRenderer(canvasRef: RefObject<HTMLCanvasElement | null>): CanvasStatus {
  const [status, setStatus] = useState<CanvasStatus>({ state: 'loading' });

  useEffect(() => {
    let isActive = true;
    let renderer: CanvasRenderer | null = null;
    let observer: ResizeObserver | null = null;
    loadRenderResources()
      .then(({ canvasKit, uiTypeface }) => {
        const canvas = canvasRef.current;
        if (!isActive || !canvas) return;
        renderer = new CanvasRenderer(canvasKit, canvas, uiTypeface);
        observer = observeSize(canvas, renderer);
        setStatus({ state: 'ready', renderer });
      })
      .catch((error: unknown) => {
        const problem = getProblemReporter().report('canvasUnavailable', error, 'Canvas');
        if (isActive) setStatus({ state: 'failed', details: problem.details });
      });
    return () => {
      isActive = false;
      observer?.disconnect();
      renderer?.dispose();
    };
  }, [canvasRef]);

  return status;
}
