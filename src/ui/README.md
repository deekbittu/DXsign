# ui

Everything the user sees around the canvas.

- `messages.ts` holds every user-facing string, grouped by feature. Components never
  hard-code text, so wording stays consistent and every message can be tested.
- `theme/` wraps the app in React Spectrum. `dxsignTheme.css` swaps Spectrum's default font
  for the bundled IBM Plex fonts and Spectrum's blue accent for DXH Studio teal, using Spectrum's
  own seafoam color scale so every shade works in both dark and light themes. Informative
  messages keep Spectrum's blue so they look different from the accent. `themeStore.ts`
  keeps the chosen color scheme (dark by default).
- `brand/` holds the DXH Studio logo.
- `shell/` is the main window: top bar (logo, document name, theme), layers panel, canvas,
  properties panel and status bar (saved state, offline state, zoom). Each area has its own
  crash boundary, so one broken panel does not take down the rest.
- `empty/` holds the standard empty state (illustration, one sentence, next step) and its
  line illustrations.
- `feedback/` explains problems; see its README.
- `overlays/` holds overlay helpers, such as freeing dialogs that closed mid-animation.

- `layers/` is the left panel: pages list and layer tree; see its README.
- `dialogs/` holds dialogs opened from anywhere, such as keyboard shortcuts.
- `files/EditMenu.tsx` is the Edit menu (undo and redo, clipboard, grouping, order).
