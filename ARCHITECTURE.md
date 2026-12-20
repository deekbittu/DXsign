# DXH Studio architecture

## Stack

React 18, TypeScript (strict), Vite. UI with React Spectrum and React Aria, IBM Plex fonts
bundled locally. Canvas rendering with CanvasKit (Skia WebAssembly). UI state in Zustand.
Storage in IndexedDB (Dexie) and the Origin Private File System. Tests with Vitest and
Playwright. All libraries are free and open source (MIT, Apache 2.0, BSD or OFL).

## Folders (by feature)

| Folder         | Job                                                                    |
| -------------- | ---------------------------------------------------------------------- |
| `src/document` | The document data model, commands with undo, history, migrations       |
| `src/io`       | Reading and writing `.dxh` files, validation, autosave and recovery    |
| `src/platform` | The platform adapter: files, fonts, storage (browser now, Tauri later) |
| `src/render`   | CanvasKit rendering; reads the document and never changes it           |
| `src/editor`   | Editor state and the canvas view                                       |
| `src/ui`       | App shell, panels, dialogs, theme, and every user-facing message       |

Folders for prototyping, inspect and whiteboard are added in their phases.

## Rules

1. Every document change is a Command with `do()` and `undo()`; history keeps 500 steps.
2. The document is plain, serializable data; nodes have stable IDs.
3. The renderer only reads the document.
4. Render only what changed and what is visible.
5. Autosave every 30 seconds and when the tab loses focus; offer recovery after a crash.
6. Every async operation handles errors and reports them to the local error log.
7. Every GPU object, image, timer and listener is cleaned up; caches have LRU limits.

## Code style (enforced by ESLint where possible)

- Files under 300 lines, functions under 40 lines.
- No `any`, no magic numbers, no TODO comments, no console output except errors.
- Each file starts with a comment saying what it does.
- All user-facing text lives in `src/ui/messages.ts`.
