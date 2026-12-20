// Checks the main window: every area is present, empty states explain themselves, and the
// theme can be switched. CanvasKit can't run in this test environment, so it is replaced.
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';
import { createDocument } from './document/createDocument';
import { useDocumentStore } from './document/documentStore';
import { messages } from './ui/messages';
import { DXSIGN_THEME_CLASS } from './ui/theme/dxsignTheme';
import { DEFAULT_COLOR_SCHEME, useThemeStore } from './ui/theme/themeStore';
import { useViewStore } from './ui/shell/viewStore';

vi.mock('./render/loadCanvasKit', () => ({
  loadCanvasKit: () => new Promise(() => undefined),
}));

describe('App', () => {
  beforeEach(() => {
    useThemeStore.setState({ colorScheme: DEFAULT_COLOR_SCHEME });
    useDocumentStore.getState().loadDocument(createDocument('Poster'));
    useViewStore.setState({ view: 'editor' });
  });

  it('shows the top bar, panels, canvas and status bar in the DXsign theme', () => {
    const { container } = render(<App />);
    expect(container.querySelector(`.${DXSIGN_THEME_CLASS}`)).not.toBeNull();
    expect(screen.getByRole('img', { name: messages.app.logoLabel })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: messages.shell.documentNameLabel })).toHaveValue(
      'Poster',
    );
    expect(screen.getByRole('img', { name: messages.shell.canvasLabel })).toBeInTheDocument();
    expect(screen.getByText(messages.status.allSaved)).toBeInTheDocument();
    expect(screen.getByText(messages.status.zoom(100))).toBeInTheDocument();
  });

  it('explains the empty layers and properties panels', () => {
    render(<App />);
    expect(screen.getByText(messages.emptyStates.layers.title)).toBeInTheDocument();
    expect(screen.getByText(messages.emptyStates.layers.hint)).toBeInTheDocument();
    expect(screen.getByText(messages.emptyStates.properties.title)).toBeInTheDocument();
    expect(screen.getByText(messages.emptyStates.properties.hint)).toBeInTheDocument();
  });

  it('switches from dark to light theme', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: messages.theme.switchToLight }));
    expect(useThemeStore.getState().colorScheme).toBe('light');
    expect(screen.getByRole('button', { name: messages.theme.switchToDark })).toBeInTheDocument();
  });
});
