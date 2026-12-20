// Checks that a crash shows DXH-APP-002 with its fix button and hides details until asked.
import { fireEvent, render, screen } from '@testing-library/react';
import { setPlatform } from '../../platform/getPlatform';
import type { PlatformAdapter } from '../../platform/platformAdapter';
import { messages } from '../messages';
import { DxsignProvider } from '../theme/DxsignProvider';
import { CrashBoundary } from './CrashBoundary';
import { getProblemReporter } from './problems';

function BrokenPanel(): never {
  throw new Error('Cannot read layer bounds');
}

describe('CrashBoundary', () => {
  beforeAll(() => {
    setPlatform({
      errorLog: {
        add: () => Promise.resolve(),
        listRecent: () => Promise.resolve([]),
        clear: () => Promise.resolve(),
      },
    } as unknown as PlatformAdapter);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows what happened, how to fix it, work safety and a reload button', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onReload = vi.fn();
    render(
      <DxsignProvider>
        <CrashBoundary area="Layers panel" onReload={onReload}>
          <BrokenPanel />
        </CrashBoundary>
      </DxsignProvider>,
    );
    const text = messages.errors.viewCrashed;
    expect(screen.getByText(text.what)).toBeInTheDocument();
    expect(screen.getByText(text.fix)).toBeInTheDocument();
    expect(screen.getByText(text.workSafety)).toBeInTheDocument();
    expect(screen.getByText(`Code: ${text.code}`)).toBeInTheDocument();
    expect(screen.queryByText(/Cannot read layer bounds/)).not.toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: messages.problems.showDetails }));
    expect(screen.getByText(/Cannot read layer bounds/)).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: messages.problems.reloadApp }));
    expect(onReload).toHaveBeenCalledOnce();
    expect(getProblemReporter().sessionProblems()[0]?.message).toBe(`${text.what} (Layers panel)`);
  });
});
