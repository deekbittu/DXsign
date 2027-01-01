// Connects the presentation <canvas> to a PlayerRenderer: loads CanvasKit, keeps the
// drawing buffer sized to the element, reports its size for the layout, and frees the
// WebGL context when the presentation closes. If CanvasKit can't start, the presentation
// closes with the DXH-RENDER-001 message.
import { useEffect, useState, type RefObject } from 'react';
import { loadRenderResources } from '../../render/loadRenderResources';
import { getProblemReporter, showProblemToast } from '../../ui/feedback/problems';
import { usePlayerStore } from './playerStore';
import { PlayerRenderer } from '../render/playerRenderer';
import type { Size } from './playerLayout';

export interface PlayerCanvas {
  readonly renderer: PlayerRenderer | null;
  readonly viewport: Size | null;
}

export function usePlayerCanvas(canvasRef: RefObject<HTMLCanvasElement | null>): PlayerCanvas {
  const [renderer, setRenderer] = useState<PlayerRenderer | null>(null);
  const [viewport, setViewport] = useState<Size | null>(null);

  useEffect(() => {
    let isActive = true;
    let created: PlayerRenderer | null = null;
    let observer: ResizeObserver | null = null;
    loadRenderResources()
      .then(({ canvasKit }) => {
        const canvas = canvasRef.current;
        if (!isActive || !canvas) return;
        const next = new PlayerRenderer(canvasKit, canvas);
        created = next;
        observer = new ResizeObserver(([entry]) => {
          if (!entry) return;
          const { width, height } = entry.contentRect;
          setViewport({ width, height });
          next.resize({ cssWidth: width, cssHeight: height, pixelRatio: window.devicePixelRatio });
        });
        observer.observe(canvas);
        setRenderer(next);
      })
      .catch((error: unknown) => {
        showProblemToast(getProblemReporter().report('canvasUnavailable', error, 'Presentation'));
        usePlayerStore.getState().close();
      });
    return () => {
      isActive = false;
      observer?.disconnect();
      created?.dispose();
    };
  }, [canvasRef]);

  return { renderer, viewport };
}
