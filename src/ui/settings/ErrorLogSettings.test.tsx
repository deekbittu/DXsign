// Checks Settings → Error log: the empty state, the list, copying details, and a
// refused clipboard (DXH-APP-003).
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { setPlatform } from '../../platform/getPlatform';
import type { ErrorLogEntry, PlatformAdapter } from '../../platform/platformAdapter';
import { getProblemReporter } from '../feedback/problems';
import { messages } from '../messages';
import { DxsignProvider } from '../theme/DxsignProvider';
import { ErrorLogSettings } from './ErrorLogSettings';

const entry: ErrorLogEntry = {
  time: '2026-12-20T10:00:00.000Z',
  code: 'DXH-FILE-002',
  message: 'This file couldn’t be opened. (Poster.dxh)',
  details: '{"kind":"syntax"}',
};

function usePlatform(entries: ErrorLogEntry[], writeText: (text: string) => Promise<void>) {
  setPlatform({
    errorLog: {
      add: () => Promise.resolve(),
      listRecent: () => Promise.resolve(entries),
      clear: () => Promise.resolve(),
    },
    clipboard: { writeText },
  } as unknown as PlatformAdapter);
}

function renderLog() {
  render(
    <DxsignProvider>
      <ErrorLogSettings />
    </DxsignProvider>,
  );
}

describe('ErrorLogSettings', () => {
  it('explains an empty log', async () => {
    usePlatform([], () => Promise.resolve());
    renderLog();
    expect(await screen.findByText(messages.settings.errorLogEmpty)).toBeInTheDocument();
    expect(screen.getByText(messages.settings.errorLogEmptyHint)).toBeInTheDocument();
  });

  it('lists problems and copies their full details', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    usePlatform([entry], writeText);
    renderLog();
    expect(await screen.findByText('DXH-FILE-002')).toBeInTheDocument();
    expect(screen.getByText(entry.message)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: messages.settings.copyDetails }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Code: DXH-FILE-002'));
    });
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('{"kind":"syntax"}'));
  });

  it('reports a refused clipboard as DXH-APP-003', async () => {
    usePlatform([entry], () => Promise.reject(new Error('NotAllowedError')));
    renderLog();
    fireEvent.click(await screen.findByRole('button', { name: messages.settings.copyDetails }));
    await waitFor(() => {
      expect(
        getProblemReporter()
          .sessionProblems()
          .some((problem) => problem.code === 'DXH-APP-003'),
      ).toBe(true);
    });
  });
});
