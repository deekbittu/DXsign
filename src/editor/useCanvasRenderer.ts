// Connects a <canvas> element to a CanvasRenderer: loads CanvasKit, keeps the drawing
// buffer sized to the element, and cleans up the GPU surface and observer on unmount.
import { useEffect, useState, type RefObject } from 'react';
import { CanvasRenderer } from '../render/canvasRenderer';
import { loadCanvasKit } from '../render/loadCanvasKit';
import { getProblemReporter } from '../ui/feedback/problems';

export type CanvasStatus =
  | { state: 'loading' }
  | { state: 'ready'; renderer: CanvasRenderer }
  | { state: 'failed'; details: string };

function observeSize(canvas: HTMLCanvasElement, renderer: CanvasRenderer): ResizeObserver {
  const observer = new ResizeObserver(([entry]) => {
    if (!entry) return;
    renderer.resize({
      cssWidth: entry.contentRect.width,
      cssHeight: entry.contentRect.height,
      pixelRatio: window.devicePixelRatio,
    });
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
    loadCanvasKit()
      .then((canvasKit) => {
        const canvas = canvasRef.current;
        if (!isActive || !canvas) return;
        renderer = new CanvasRenderer(canvasKit, canvas);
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
