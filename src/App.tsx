// Root component of DXsign. The full app shell replaces this in a later step.
import { messages } from './ui/messages';

export function App() {
  return (
    <main>
      <h1>{messages.app.name}</h1>
      <p>{messages.app.tagline}</p>
    </main>
  );
}
