// The design canvas in the middle of the window. It draws the current document with
// CanvasKit in the current theme's canvas color, or explains why it can't.
import { useEffect, useMemo, useRef } from 'react';
import { Button, View } from '@adobe/react-spectrum';
import { CANVAS_BACKGROUND_COLORS } from '../render/canvasColors';
import { ProblemAlert } from '../ui/feedback/ProblemAlert';
import { messages } from '../ui/messages';
import { useThemeStore } from '../ui/theme/themeStore';
import { useCanvasRenderer } from './useCanvasRenderer';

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
  const scene = useMemo(
    () => ({ backgroundColor: CANVAS_BACKGROUND_COLORS[colorScheme] }),
    [colorScheme],
  );

  useEffect(() => {
    if (status.state === 'ready') status.renderer.setScene(scene);
  }, [status, scene]);

  return (
    <View
      gridArea="canvas"
      position="relative"
      overflow="hidden"
      UNSAFE_style={{ background: scene.backgroundColor }}
    >
      <canvas
        ref={canvasRef}
        aria-label={messages.shell.canvasLabel}
        role="img"
        style={fillParent}
      />
      {status.state === 'failed' ? <CanvasProblem details={status.details} /> : null}
    </View>
  );
}
