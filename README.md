# DXsign

A personal, offline-first design tool: vector editor, prototyping, developer inspect mode
and whiteboard. It runs in the browser as an installable Progressive Web App.

## Run it

Requires Node.js 22 (see `.nvmrc`).

```sh
npm install
npm run dev        # start the app at http://localhost:5173
```

## Checks

```sh
npm run check      # lint, formatting, type-check and unit tests
npm run test:e2e   # end-to-end tests in Chromium (builds the app first)
```

To use an installed Chrome instead of Playwright's own Chromium, set `DXSIGN_CHROME_PATH`
to the Chrome executable before running `npm run test:e2e`.

## Documents

- [ARCHITECTURE.md](ARCHITECTURE.md): how the app is put together and the rules it follows
- [CHANGELOG.md](CHANGELOG.md): what changed in each step
- [HELP.md](HELP.md): every error code, its cause and how to fix it
