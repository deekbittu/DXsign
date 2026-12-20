// Checks that a canvas that can't start shows DXH-RENDER-001 with its fix and records it.
import { render, screen } from '@testing-library/react';
import { messages } from '../ui/messages';
import { DxsignProvider } from '../ui/theme/DxsignProvider';
import { getProblemReporter } from '../ui/feedback/problems';
import { setPlatform } from '../platform/getPlatform';
import type { PlatformAdapter } from '../platform/platformAdapter';
import { CanvasView } from './CanvasView';

vi.mock('../render/loadRenderResources', () => ({
  loadRenderResources: () => Promise.reject(new Error('WebAssembly.instantiate failed')),
}));

describe('CanvasView', () => {
  beforeAll(() => {
    setPlatform({
      errorLog: {
        add: () => Promise.resolve(),
        listRecent: () => Promise.resolve([]),
        clear: () => Promise.resolve(),
      },
    } as unknown as PlatformAdapter);
  });

  it('explains when the canvas cannot start', async () => {
    render(
      <DxsignProvider>
        <CanvasView />
      </DxsignProvider>,
    );
    const text = messages.errors.canvasUnavailable;
    expect(await screen.findByText(text.what)).toBeInTheDocument();
    expect(screen.getByText(text.fix)).toBeInTheDocument();
    expect(screen.getByText(text.workSafety)).toBeInTheDocument();
    expect(screen.getByText('Code: DXH-RENDER-001')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: messages.problems.reloadApp })).toBeInTheDocument();
    expect(getProblemReporter().sessionProblems()[0]?.details).toContain(
      'WebAssembly.instantiate failed',
    );
  });
});
