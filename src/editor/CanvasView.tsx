// The design canvas in the middle of the window. It draws the current page with CanvasKit,
// passes pointer and keyboard input to the tools, imports dropped files, shows rulers, or
// explains why it can't draw. Boards add their empty state and the + buttons around a
// selected sticky note, and the connector tool's side dots.
import { useEffect, useRef } from 'react';
import { Button, View } from '@adobe/react-spectrum';
import { useFonts } from '../fonts/useFonts';
import { CANVAS_BACKGROUND_COLORS } from '../render/canvasColors';
import { ProblemAlert } from '../ui/feedback/ProblemAlert';
import { messages } from '../ui/messages';
import { useThemeStore } from '../ui/theme/themeStore';
import { Rulers } from './rulers/Rulers';
import { TextEditor } from './text/TextEditor';
import { useEditorShortcuts } from './shortcuts/useEditorShortcuts';
import { useCanvasInput } from './useCanvasInput';
import { useCanvasRenderer } from './useCanvasRenderer';
import { useDocumentView } from './useDocumentView';
import { useEditorStore } from './editorStore';
import { useFileDrop } from './useFileDrop';
import { useRenderInput } from './useRenderInput';
import { BoardEmptyState } from '../ui/whiteboard/BoardEmptyState';
import { StickyAddButtons } from '../ui/whiteboard/StickyAddButtons';
import { ConnectorDots } from '../ui/whiteboard/ConnectorDots';

const fillParent = { display: 'block', width: '100%', height: '100%' } as const;

function reloadApp() {
  window.location.reload();
}

function CanvasProblem({ details }: { details: string }) {
  return (
    <View position="absolute" top="size-200" left="size-200" right="size-200">
      <ProblemAlert
        text={messages.errors.canvasUnavailable}
        details={details}
        actions={
          <Button variant="accent" onPress={reloadApp}>
            {messages.problems.reloadApp}
          </Button>
        }
      />
    </View>
  );
}

export function CanvasView() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const status = useCanvasRenderer(canvasRef);
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const renderInput = useRenderInput();
  const hasViewport = useEditorStore((state) => state.viewport.width > 0);
  // Input waits until the canvas can draw and the first view is set, so nothing is drawn
  // at a position the view is about to move away from.
  const isReady = status.state === 'ready' && hasViewport;
  useCanvasInput(canvasRef, isReady);
  useFileDrop(canvasRef, isReady);
  useEditorShortcuts();
  useDocumentView();
  useFonts(isReady);

  useEffect(() => {
    if (status.state === 'ready' && renderInput) status.renderer.setInput(renderInput);
  }, [status, renderInput]);

  return (
    <View
      gridArea="canvas"
      position="relative"
      overflow="hidden"
      UNSAFE_style={{ background: CANVAS_BACKGROUND_COLORS[colorScheme] }}
    >
      <canvas
        ref={canvasRef}
        aria-label={messages.shell.canvasLabel}
        role="img"
        tabIndex={-1}
        data-state={isReady ? 'ready' : status.state}
        style={fillParent}
      />
      <TextEditor />
      {isReady ? <StickyAddButtons /> : null}
      {isReady ? <ConnectorDots /> : null}
      {isReady ? <BoardEmptyState /> : null}
      <Rulers />
      {status.state === 'failed' ? <CanvasProblem details={status.details} /> : null}
    </View>
  );
}
