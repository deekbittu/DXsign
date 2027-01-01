// The running prototype, over the whole window in the same tab. It draws on its own
// canvas, runs the links people click, and leaves the document untouched.
import { useEffect, useMemo, useRef } from 'react';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import type { DxhDocument } from '../../document/documentModel';
import { playerFrames, presentationOf } from '../../prototype/player/playerFrames';
import { startDelays, type PlayerContext } from '../../prototype/player/playerEvents';
import { usePlayerStore, type PlayerSession } from '../../prototype/player/playerStore';
import { usePlayerCanvas } from '../../prototype/player/usePlayerCanvas';
import { usePlayerKeys, usePlayerPointer } from '../../prototype/player/usePlayerInput';
import { messages } from '../messages';
import { PresentationControls } from './PresentationControls';

const PRESENTATION_LAYER = 100;

function usePlayerContext(document: DxhDocument, session: PlayerSession) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { renderer, viewport } = usePlayerCanvas(canvasRef);
  const hints = usePlayerStore((state) => state.hints);
  const settings = presentationOf(document, session.pageId);
  const frames = useMemo(
    () => (viewport ? playerFrames(document, session.state, viewport, settings.device) : null),
    [document, session.state, viewport, settings.device],
  );
  useEffect(() => {
    if (!renderer || !frames) return;
    renderer.setInput({
      document,
      pageId: session.pageId,
      layout: frames.layout,
      overlayBackgrounds: frames.overlayBackgrounds,
      hints,
      backgroundColor: settings.background,
    });
  }, [renderer, frames, document, session.pageId, hints, settings.background]);
  const context: PlayerContext | null =
    renderer && frames ? { document, scene: renderer.scene, layout: frames.layout } : null;
  return { canvasRef, context, settings, hasScreen: frames !== null || !viewport };
}

function PlayerStage({ session }: { readonly session: PlayerSession }) {
  const document = useDocumentStore(selectDocument);
  const { canvasRef, context, settings, hasScreen } = usePlayerContext(document, session);
  const pointer = usePlayerPointer(context);
  usePlayerKeys(document);
  useEffect(() => startDelays(document, session.state), [document, session.state]);
  useEffect(() => {
    if (!hasScreen) usePlayerStore.getState().close();
  }, [hasScreen]);
  return (
    <div
      role="region"
      aria-label={messages.prototype.presentation.label}
      style={{ position: 'fixed', inset: 0, zIndex: PRESENTATION_LAYER, display: 'flex' }}
      className="presentation-view"
    >
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
        <PresentationControls pageId={session.pageId} settings={settings} />
        <canvas
          ref={canvasRef}
          data-testid="presentation-canvas"
          data-screen={session.state.screenId}
          style={{ flex: 1, minHeight: 0, width: '100%', background: settings.background }}
          {...pointer}
        />
      </div>
    </div>
  );
}

export function PresentationView() {
  const session = usePlayerStore((state) => state.session);
  return session ? <PlayerStage session={session} /> : null;
}
