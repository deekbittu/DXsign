# ui

Everything the user sees around the canvas.

- `messages.ts` holds every user-facing string, grouped by feature. Components never
  hard-code text, so wording stays consistent and every message can be tested.
- `theme/` wraps the app in React Spectrum. `dxsignTheme.css` swaps Spectrum's default font
  for the bundled IBM Plex fonts and Spectrum's blue accent for DXsign teal, using Spectrum's
  own seafoam color scale so every shade works in both dark and light themes. Informative
  messages keep Spectrum's blue so they look different from the accent. `themeStore.ts`
  keeps the chosen color scheme (dark by default).
- `brand/` holds the DXsign logo.
