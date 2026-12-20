# DXH Studio

A personal, offline-first design tool: vector editor, prototyping, developer inspect mode
and whiteboard. It runs in the browser as an installable Progressive Web App.

## Run it

Requires Node.js 22 (see `.nvmrc`).

```sh
npm install
npm run dev        # start the app at http://localhost:5173
```

## Use it every day (no hosting needed)

DXH Studio runs entirely on your computer. Nothing is uploaded anywhere.

```sh
npm install
npm run build      # make the production app in dist/
npm run preview    # serve it at http://localhost:4173
```

Open http://localhost:4173 in Chrome or Edge, then choose **Install DXH Studio** from the
install icon in the address bar (or the browser menu). After that, DXH Studio opens from its
own icon and works offline, even when `npm run preview` is not running.

To update after pulling new code, run `npm run build` and `npm run preview` again and open
the app once. It will offer to reload into the new version.

## Checks

```sh
npm run check      # lint, formatting, type-check and unit tests
npm run test:e2e   # end-to-end tests in Chromium (builds the app first)
```

Performance and long-running checks:

```sh
npm run test:perf    # load time and opening a 50 MB file
npm run soak         # 20-minute soak test
npm run soak:local   # 8-hour soak test; leave the computer awake. Report: soak-results/
```

The first time, run `npx playwright install chromium` to download the free test browser.

To use an installed Chrome instead of Playwright's own Chromium, set `DXSIGN_CHROME_PATH`
to the Chrome executable before running `npm run test:e2e`.

## Documents

- [ARCHITECTURE.md](ARCHITECTURE.md): how the app is put together and the rules it follows
- [CHANGELOG.md](CHANGELOG.md): what changed in each step
- [HELP.md](HELP.md): every error code, its cause and how to fix it
