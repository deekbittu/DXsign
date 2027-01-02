# DXH Studio architecture

## Stack

React 18, TypeScript (strict), Vite. UI with React Spectrum and React Aria, IBM Plex fonts
bundled locally. Canvas rendering with CanvasKit (Skia WebAssembly). UI state in Zustand.
Storage in IndexedDB (Dexie) and the Origin Private File System. PDF export with
pdf-lib, PDF import with pdf.js, font outlines with opentype.js and woff2-encoder, zip
files with fflate. Tests with Vitest and Playwright. All libraries are free and open source
(MIT, Apache 2.0, BSD or OFL).

## Folders (by feature)

| Folder           | Job                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `src/document`   | The document data model, commands with undo, history, migrations                              |
| `src/io`         | `.dxh` files, validation, autosave, recovery, import and export                               |
| `src/platform`   | The platform adapter: files, fonts, storage (browser now, Tauri later)                        |
| `src/render`     | CanvasKit rendering; reads the document and never changes it                                  |
| `src/editor`     | Editor state, camera, tools, snapping, shortcuts and the canvas view                          |
| `src/fonts`      | Bundled, uploaded and local fonts; the missing-font check                                     |
| `src/prototype`  | Prototype links and modes, and the presentation player                                        |
| `src/inspect`    | Inspect mode: measurements, values, code, Ready for dev, export queue, versions, React export |
| `src/whiteboard` | Boards: sticky notes, board tools and shortcuts, board settings                               |
| `src/ui`         | App shell, panels, dialogs, theme, and every user-facing message                              |

Boards are the same document type with `"type": "board"`: sticky notes are frames with
`sticky` set, so moving, copying, undo and export need nothing new, and `settleDocument`
fits each note's and shape's text after every command. Connectors are groups whose
children are rebuilt from their ends in the same step, so they follow moved layers and
undo with them. Inspect mode only reads the document: its
canvas input never starts a drag, and editing shortcuts (except undo and redo) are off
while it is on. Its one edit, the Ready for dev mark, is a command like any other; the
export queue is kept in app settings, not the document. Prototype links live in the
document, so they go through commands like any edit; `settleDocument` drops links whose
target was deleted in the same command, so undo restores both.

## Rules

1. Every document change is a Command with `do()` and `undo()`; history keeps 500 steps.
2. The document is plain, serializable data; nodes have stable IDs.
3. The renderer only reads the document.
4. Render only what changed and what is visible.
5. Autosave every 30 seconds and when the tab loses focus; offer recovery after a crash.
6. Every async operation handles errors and reports them to the local error log.
7. Every GPU object, image, timer and listener is cleaned up; caches have LRU limits.

## How the app starts and works offline

`main.tsx` sets up error handlers, the theme and the service worker, then shows `App`.
The editor window (`AppShell`), the settings tabs and the main-thread file reader load as
separate chunks, so the start screen appears first. The service worker (vite-plugin-pwa
with Workbox) stores every built file, including the CanvasKit WebAssembly, so the app starts
with no network after one visit. A new version is never applied by itself: the user is
asked, and work is autosaved before the reload.

Large files are parsed and validated in a Web Worker (`io/readDxh.worker.ts`), one worker
per read, ended as soon as it answers. The worker sends a valid document back as JSON text,
which the main thread parses faster than the browser can copy a large object tree.

## How the canvas works

- The document holds layers in a flat map; frames and pages list children back to front.
  Each layer's position is relative to its parent frame and rotates around its center.
- The editor store holds the camera (`screen = page × zoom + offset`), selection, tool and
  view options. None of that is saved in the file.
- A pointer press starts a tool session. While dragging, a preview document is shown
  (`documentStore.preview`); when the drag ends, one Command is run, so one undo takes it
  back. Escape cancels the drag.
- The scene index (`render/scene`) keeps visible layers in an rbush tree. It answers "what
  is under the pointer", "what is in view" and "what changed since the last frame".
  Each rebuild reuses the items of layers whose node and parent did not change, so moving
  one layer on a big page skips the matrix and bounds work for everything else.
- The renderer keeps the design in an offscreen image. Edits redraw only changed areas; a
  pan moves the image and draws only the new edges; a zoom redraws what is in view. Editor
  marks are drawn on top every frame in screen pixels.
- The properties panel (`ui/properties`) edits the selected layers. Every change is one
  Command; while a number is being dragged or typed it shows a preview and commits
  after a short pause, so one undo takes back one edit.
- Groups have no look of their own; their box always fits their children. Commands
  that change layers refit the groups around them (`document/nodes/groupFit.ts`), and
  changes that touch many places at once are recorded as a diff (`editCommand.ts`), so
  undo stays exact.
- Vector layers keep their paths in their own box, so moving or rotating them never
  touches the points; resizing scales the points, and editing points refits the box
  (`document/nodes/vectorFit.ts`). Boolean operations and flatten turn layers into
  outlines and combine them with CanvasKit's path operations, on the main thread for
  now (they take milliseconds for typical shapes).
- A mask layer adds its ID to the clip list of the layers above it in the scene index, so
  the renderer clips them to its outline the same way frames clip their children.
- Text is laid out by CanvasKit's paragraph engine (`render/text/textLayout.ts`) and
  drawn from its glyph runs, so every paint (fills, gradients, images, strokes, drop
  shadows) works on letters as on shapes. Each font face is registered under its own
  alias, so a layer always gets the face it names or the nearest weight of its family;
  a missing family is drawn in IBM Plex Sans. The document layer can't load fonts, so
  the renderer registers a measurer (`document/nodes/textFit.ts`) that commands use to
  keep auto-sized text boxes fitting their text.
- Every `editCommand` (and every drag preview) runs `settleDocument` on the layers the
  edit touched: first `document/library/syncLibrary.ts` copies style and variable values
  into linked layers (or unlinks a layer whose linked field was edited by hand), then
  `document/components/instanceSync.ts` rebuilds affected instances from their
  components (copies with stable IDs, then overrides, then property values; hand edits
  to copies become overrides), then layout runs. Linked values and instance copies are
  saved in the file, so the renderer never resolves anything.
- Layout lives in `document/layout`. `settleLayout` runs last, on the layers touched: resized plain frames move their children
  by constraints, and Auto Layout frames touched by the edit place their children again,
  deepest first, rippling up through hug frames. It is pure and gives the same result if
  run twice, so undo stays exact. Auto Layout children are saved with their laid-out
  boxes, so the renderer and file readers need no layout code.
- The layers panel is a virtualized React Aria tree that shares the editor's selection.
  It reads the saved document, not the drag preview, so dragging on the canvas doesn't
  rebuild it every frame.
- Import and export live in `io/import` and `io/export`. Exporters work on a copy of the
  layer alone on a page (`io/export/isolate.ts`, `render/exportScene.ts`) and reuse the
  canvas drawing code: PNG/JPG draw on an offscreen CanvasKit surface, SVG and PDF
  (pdf-lib) walk the layer tree and write paths, and text outlines come from the font
  file through opentype.js (WOFF2 unpacked with woff2-encoder). Importers return new
  layers and assets plus a report; the editor adds them in one undo step. SVG import
  attaches the SVG out of sight so the browser resolves styles and transforms; PDF import
  reads pdf.js operator lists. pdf-lib, pdf.js and woff2-encoder load only when used.
- Spectrum's toasts animate with a page view transition, during which the browser ignores
  clicks. Transitions are set to finish at once (`pageReset.css`) so no click on the canvas
  is lost after a toast.

## Memory and cleanup

- Each canvas owns one WebGL context. `CanvasRenderer.dispose()` deletes the surface,
  abandons the GPU context and calls CanvasKit's `deleteContext`, which releases the canvas.
  Without that, every closed design kept its whole editor DOM in memory (found by the soak
  test).
- Hooks remove every listener and observer on unmount.
- Capped lists: undo history 500, recent files 20, autosaved copies 5, saved error log 500,
  session problems 200, parsed colors 512 (LRU).

## Quality checks

| Check        | Command              | Target                                                           |
| ------------ | -------------------- | ---------------------------------------------------------------- |
| Unit tests   | `npm test`           | All pass                                                         |
| Browser      | `npm run test:e2e`   | All pass (includes the performance tests)                        |
| Performance  | `npm run test:perf`  | Ready in under 2 s; a 50 MB `.dxh` opens in under 3 s            |
| Canvas speed | `npm run test:speed` | 10,000 layers: pan and zoom at 60 fps on a real GPU              |
| Input delay  | `npm run test:speed` | 10,000 layers: a drag or key shows within 2 frames (GPU)         |
| Transitions  | `npm run test:speed` | Smart animate, 500 layers per frame: 60 fps, starts in 2 frames  |
| Board speed  | `npm run test:speed` | 5,000 notes + 1,000 connectors: 60 fps; drag/type in 16 ms (GPU) |
| Board files  | `npm run test:speed` | 50 MB board opens under 3 s; template insert under 500 ms        |
| Soak, CI     | `npm run soak`       | 20 min: no errors, heap growth under 15 MB, DOM size flat        |
| Soak, local  | `npm run soak:local` | Same checks over 8 hours; report in `soak-results/`              |

"No held DOM" means the page size stays flat and Chrome DevTools finds no removed elements
still held by the app (`DOM.getDetachedDomNodes`). Chrome's raw node counter is reported
too, but it also counts elements waiting to be swept, so it is not used as a pass mark.
Each detached-element query uses a fresh DevTools session that is closed right after:
DevTools keeps every element it has reported alive while its session is open, which made
the count grow on its own on slower machines (the inconsistent GitHub results in Phase 0). The soak
also finds elements by attribute and text instead of `getByRole` with a name: to compute
names Playwright reads `ariaLabelledByElements`, which makes Chrome cache the referenced
elements and keep closed dialogs alive, which looked like a leak in the app. Every soak
locator also picks a single element, because a strict-mode retry on two overlapping
dialogs makes Playwright build selectors that read the same property. Because other
Playwright paths can still fill that cache, the final check counts detached elements from
a heap snapshot and treats paths through the cache as weak (`e2e/fixtures/heapSnapshot.ts`);
a planted leak still fails it. One real retention was found this way: React Aria keeps
elements that were mid-transition in a module map, and Chrome does not always end the
transition of an overlay removed mid-fade. `ui/overlays/transitionCleanup.ts` sends
`transitioncancel` to such elements so closed dialogs are freed.

Headless test browsers draw without a GPU, so the canvas speed test only fails below 10 fps
there and reports the measured frame rate. The input-delay test times each pointer move
or arrow key until the frame showing it is drawn, and only fails above 1 s without a
GPU. It found that the layers panel listed every layer inside closed frames and grew
taller than the window (so it drew all rows): rows now list only open frames' children
and the panel scrolls, which took pan at 10,000 layers from about 40 to 60 fps here. Run `npm run test:speed` with
`DXSIGN_CHROME_PATH` pointing to an installed Chrome on a computer with a GPU to check the
60 fps target.

The board speed test (`e2e/boardSpeed.spec.ts`, boards built by `e2e/fixtures/bigBoard.ts`)
found three slow paths, now fixed: adding many layers copied the node map once per layer
(`addNodes` now copies it once), settling connectors looked at every layer on each edit
(connector ids are now cached per document version), and voting dots and Ready badges
were checked for every layer on each frame (now only for what is in view). Without a GPU
the drag and typing times include about two frames of headless drawing, so they read
about 30 to 45 ms here; the 16 ms target is for a computer with a GPU.

Each soak round also opens a board (`e2e/fixtures/soakBoard.ts`): it adds a note, a shape
and a connector, votes, runs the timer, inserts a template every few rounds, deletes
everything and saves.

The CI soak runs from the Actions tab or weekly, not on every push, to stay inside the free
GitHub Actions minutes.

## Code style (enforced by ESLint where possible)

- Files under 300 lines, functions under 40 lines.
- No `any`, no magic numbers, no TODO comments, no console output except errors.
- Each file starts with a comment saying what it does.
- All user-facing text lives in `src/ui/messages.ts`.
