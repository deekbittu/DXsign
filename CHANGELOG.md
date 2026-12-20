# Changelog

## Unreleased

### Phase 0, step 3: platform adapter

- One platform adapter for files, assets and storage, so a desktop version can reuse every
  feature.
- Chrome and Edge open and save files in place; Safari and Firefox use upload and download.
- Large assets stored in the browser's private file system.
- Storage usage reporting and a request that the browser keeps DXsign's data.
- All platform failures reported as one error type with a plain-language kind.

### Phase 0, step 2: theme, fonts, accent and logo

- React Spectrum with a DXsign theme: dark by default, light optional, medium scale.
- IBM Plex Sans and Plex Mono bundled in the app (no network needed) and used everywhere
  in place of Spectrum's default font.
- DXsign teal accent (#0E9F9A) on buttons, focus rings and selection; informative messages
  stay blue.
- DXsign logo as an app component and tab icon; theme switch button.

### Phase 0, step 1: project setup

- Vite, React 18 and strict TypeScript project.
- ESLint rules for the code style (file and function size, no `any`, no magic numbers,
  no TODO comments), Prettier formatting.
- Vitest unit tests and Playwright end-to-end tests.
- GitHub Actions CI: lint, formatting, type-check, unit tests, build, end-to-end tests.
- DXsign logo used as the browser tab icon.
