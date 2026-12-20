// Checks that the app renders in the DXsign theme and the theme button switches schemes.
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';
import { messages } from './ui/messages';
import { DXSIGN_THEME_CLASS } from './ui/theme/dxsignTheme';
import { DEFAULT_COLOR_SCHEME, useThemeStore } from './ui/theme/themeStore';

describe('App', () => {
  beforeEach(() => {
    useThemeStore.setState({ colorScheme: DEFAULT_COLOR_SCHEME });
  });

  it('shows the logo, name and tagline inside the DXsign theme', () => {
    const { container } = render(<App />);
    expect(screen.getByRole('heading', { name: messages.app.name })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: messages.app.logoLabel })).toBeInTheDocument();
    expect(screen.getByText(messages.app.tagline)).toBeInTheDocument();
    expect(container.querySelector(`.${DXSIGN_THEME_CLASS}`)).not.toBeNull();
  });

  it('switches from dark to light theme', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: messages.theme.switchToLight }));
    expect(useThemeStore.getState().colorScheme).toBe('light');
    expect(screen.getByRole('button', { name: messages.theme.switchToDark })).toBeInTheDocument();
  });
});
