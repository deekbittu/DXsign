# ui/overlays

Helpers for dialogs, menus and other overlays.

- `transitionCleanup.ts` works around a React Aria retention: React Aria remembers every
  element with a running CSS transition until it ends, and Chrome does not always say so
  when an overlay is removed mid-fade. The helper sends `transitioncancel` to elements that
  have left the page, so closed overlays are freed. `main.tsx` installs it once.
