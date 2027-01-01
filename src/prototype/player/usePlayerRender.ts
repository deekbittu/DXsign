// Feeds the presentation renderer: places the current view (and, during a transition, the
// view it came from) in the window with scrolled content moved, and passes the highlighted
// layers and background.
import { useEffect, useMemo, useRef } from 'react';
import type { DxhDocument } from '../../document/documentModel';
import { transitionLayers } from '../animation/transitionLayers';
import type { PlayerTransitionInput } from '../render/playerRenderer';
import type { PlayerContext } from './playerEvents';
import { playerFrames, presentationOf, type PlayerFrames } from './playerFrames';
import type { Size } from './playerLayout';
import { usePlayerStore, type PlayerSession } from './playerStore';
import { scrollBars } from './scrollBars';
import { scrolledDocument } from './scrolling';
import { usePlayerCanvas } from './usePlayerCanvas';
import { visibleFrames } from './playerState';

function finishAnimation() {
  usePlayerStore.getState().finishAnimation();
}

function transitionInput(
  document: DxhDocument,
  session: PlayerSession,
  viewport: Size,
  device: Size | null,
): PlayerTransitionInput | null {
  const { animation, state } = session;
  const from = animation ? playerFrames(document, animation.from, viewport, device) : null;
  if (!animation || !from) return null;
  return {
    from,
    layers: transitionLayers(animation.from, state),
    transition: animation.transition,
    startedAt: animation.startedAt,
    onFinish: finishAnimation,
  };
}

function useFrames(document: DxhDocument, session: PlayerSession, viewport: Size | null) {
  const { device } = presentationOf(document, session.pageId);
  return useMemo(() => {
    if (!viewport) return { frames: null, animation: null };
    const frames: PlayerFrames | null = playerFrames(document, session.state, viewport, device);
    return { frames, animation: transitionInput(document, session, viewport, device) };
  }, [document, session, viewport, device]);
}

/** The frames on screen (and those being left), with scrolled content moved. */
function useShownDocument(document: DxhDocument, session: PlayerSession): DxhDocument {
  return useMemo(() => {
    const from = session.animation ? visibleFrames(session.animation.from) : [];
    const frameIds = [...visibleFrames(session.state), ...from];
    return scrolledDocument(document, session.pageId, frameIds, session.scroll);
  }, [document, session]);
}

export function usePlayerRender(source: DxhDocument, session: PlayerSession) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const document = useShownDocument(source, session);
  const { renderer, viewport } = usePlayerCanvas(canvasRef);
  const hints = usePlayerStore((state) => state.hints);
  const settings = presentationOf(document, session.pageId);
  const { frames, animation } = useFrames(document, session, viewport);
  useEffect(() => {
    if (!renderer || !frames) return;
    renderer.setInput({
      document,
      pageId: session.pageId,
      layout: frames.layout,
      overlayBackgrounds: frames.overlayBackgrounds,
      hints,
      backgroundColor: settings.background,
      animation,
      scrollBars: scrollBars(document, source, frames.layout, session.scroll),
    });
  }, [renderer, frames, animation, document, source, session, hints, settings.background]);
  const context: PlayerContext | null =
    renderer && frames ? { document, source, scene: renderer.scene, layout: frames.layout } : null;
  return { canvasRef, context, settings, hasScreen: frames !== null || !viewport };
}
