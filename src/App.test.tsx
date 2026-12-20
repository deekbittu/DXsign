// Checks that the app renders its name and tagline from the messages file.
import { render, screen } from '@testing-library/react';
import { App } from './App';
import { messages } from './ui/messages';

describe('App', () => {
  it('shows the app name and tagline', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: messages.app.name })).toBeInTheDocument();
    expect(screen.getByText(messages.app.tagline)).toBeInTheDocument();
  });
});
