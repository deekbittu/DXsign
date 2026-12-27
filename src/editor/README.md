# editor

The editing surface: the canvas, the tools and the view.

- `CanvasView.tsx` is the canvas in the middle of the window. It passes the page, camera
  and editor marks to the renderer, shows rulers, and shows DXH-RENDER-001 with
  **Reload DXH Studio** if CanvasKit cannot start. Input is switched on only once the
  canvas can draw and the first view is set (`data-input="on"` tells tests it is ready).
- `useFileDrop.ts` imports files dropped on the canvas. `actions/importActions.ts` and
  `actions/exportActions.ts` run imports (File menu, paste, drop) and exports; the import
  report waits in `actions/importReportStore.ts` for `ui/dialogs/ImportReportDialog.tsx`.
- `editorStore.ts` (Zustand) holds what is not part of the document: camera, current page,
  selection, hovered layer, current tool, view options, the selection box and smart guides.
- `camera/` converts between screen and page coordinates, zooms around a point (2%–25,600%)
  and fits boxes in view.
- `tools/` holds the tools. Each press starts a session (`move`, `end`, `cancel`):
  - move tool: select, Shift-click to add, Ctrl/Cmd-click for the deepest layer, drag to
    move, drag a handle to resize (Shift keeps the ratio, Alt resizes from the center),
    drag just outside a corner to rotate (Shift snaps to 15°), drag on empty canvas to
    select with a box; dragging layers inside an Auto Layout frame reorders them
    (`tools/layoutReorderSession.ts`);
  - frame, rectangle, ellipse, polygon and star tools: drag to draw, click for 100 × 100;
    drawing inside a frame puts the new layer in it;
  - line and arrow tools: drag from start to end (Shift snaps to 45°), click for a
    100-pixel line;
  - pen tool: click for corners, drag for curves, click the first point to close;
    pencil tool: freehand strokes, simplified and smoothed (`vector/`);
  - point editing (move tool, after a double-click or Enter on a vector): drag points
    and handles, Delete removes a point (`tools/pointEditTool.ts`);
  - text tool (T): click for a line that grows as you type, drag for a box that wraps
    (`text/`); double-click or Enter edits a text layer;
  - hand tool, Space, the middle button and the wheel pan; Ctrl/Cmd + wheel zooms.
    While dragging, a preview document is shown; one Command is run when the drag ends, so
    undo takes it back in one step.
- `snapping/` finds smart guides (edges and centers of nearby layers within 5 screen
  pixels). `selection/` finds the layer under the pointer and the selection handles.
- `shortcuts/` is the keyboard shortcut table, matched by key position so it works with
  any keyboard layout. The shortcuts dialog and the Edit menu read the same table, with
  labels written the way Windows, Linux or macOS writes them.
- `rulers/` draws the rulers with the selection's extent highlighted.
- `clipboard/` turns layers into clipboard text and back (new IDs, same place on the
  page, images included).
- `vector/` holds the pen's state, pencil smoothing, point editing helpers, and the
  outlines used by boolean operations and flatten.
- `actions/` holds zoom, selection, clipboard, layer (group, order, hide, lock, rename),
  vector (boolean operations, flatten, masks),
  page and frame-preset actions shared by shortcuts, menus
  and panels. `framePresets.ts` lists frame sizes, named by size only.
