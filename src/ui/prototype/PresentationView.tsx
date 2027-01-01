// The running prototype, over the whole window in the same tab. It draws on its own
// canvas, runs the links people click, and leaves the document untouched.
import { useEffect } from 'react';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { startDelays } from '../../prototype/player/playerEvents';
import { usePlayerStore, type PlayerSession } from '../../prototype/player/playerStore';
import { usePlayerRender } from '../../prototype/player/usePlayerRender';
import { usePlayerKeys, usePlayerPointer } from '../../prototype/player/usePlayerInput';
import { messages } from '../messages';
import { PresentationControls } from './PresentationControls';

const PRESENTATION_LAYER = 100;

function PlayerStage({ session }: { readonly session: PlayerSession }) {
  const document = useDocumentStore(selectDocument);
  const { canvasRef, context, settings, hasScreen } = usePlayerRender(document, session);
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
          data-animating={session.animation ? 'true' : 'false'}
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
