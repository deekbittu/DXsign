# Changelog

## Unreleased

### Phase 4, milestone 4F: speed and soak checks for boards

- Speed tests for boards: 5,000 notes and 1,000 connectors pan and zoom at 60 fps; a 50 MB
  board opens in about 1 s; a template is added in about 0.4 s.
- Faster editing on big pages: dragging a shape joined by 50 connectors and typing in a
  note on a 5,000-note board take about half the time they did; dragging on big designs
  is faster too.
- The soak test now uses a board in every round.
- After Reset, the timer keeps the focus in its popover, so Escape still closes it.

### Phase 4, milestone 4E: templates and copying between boards and designs

- Templates dialog with Brainstorm, Retro, Flowchart and User journey, opened from the
  empty board's "Use a template" button or File > Insert template…; a template is added
  in one undo step in the middle of the view.
- Board elements pasted into a design become plain layers; design layers pasted into a
  board are kept as they are. Copied connectors stay joined to the copied elements.
- Pasting with a note, shape, stamp or table selected no longer puts the copy inside it.

### Phase 4, milestone 4D: tables, timer and voting

- Table tool on boards: tables with a header row, typed in by double-clicking a cell;
  Table panel for rows and columns (`boardTable`, `tableCell`, format 12).
- Voting: "Voting as", votes each, Start and End voting, Shift+click to take a vote back,
  vote counts on notes and shapes, results list and Clear votes (`votes`, format 12).
- Board timer in the top bar with pause, reset, a chime made by the browser, a mute switch
  and a "Time is up." message.

### Phase 4, milestone 4C: sections, stamps, marker and highlighter

- Section tool (Shift+S on boards): titled, colored areas that take in the elements
  inside them; dragging elements in or out moves them in or out (`section`, format 12).
- Stamp tool (E on boards): thumbs up, heart, star, check, question and +1 stamps, signed
  with the name from Settings (`stamp`, format 12).
- Marker (M) and highlighter (Shift+M) on boards: freehand ink with round ends; highlighter
  ink is see-through and goes behind everything (`ink`, format 12).

### Phase 4, milestone 4B: shapes with text and connectors

- Shape tool (R on boards): rectangle, rounded rectangle, ellipse, diamond, triangle and
  speech bubble, with text that fits inside; Shape section for the outline and fill
  (`boardShape`, format 12).
- Connector tool (C on boards): drag between elements; dots show each side. Straight,
  elbow or curved paths, arrowheads and a label (`connector`, format 12). Connectors follow
  moved elements; an end whose element is deleted stays in place.
- Shortcut keys can now mean different tools on boards and designs (R, C).

### Phase 4, milestone 4A: boards and sticky notes

- Create new board (start screen) and File > New board: whiteboard documents
  (`"type": "board"`) with their own tools (Move, Sticky note S, Text, Hand), no Prototype
  or Inspect mode, no Present button and no design exports.
- Empty board state "Your board is empty." with Add sticky note.
- Sticky notes in eight colors with an author label, text that shrinks to fit, + buttons
  to add the next note on any side, and a Sticky note section for the color. Notes are
  named after their text. Format version 12 (`sticky` on frames); version 11 files open
  unchanged.
- Alt+drag duplicates layers (boards and designs).
- Settings > Whiteboard > Your name, kept on this device.

### Phase 3, milestone 3G: offline HTML prototype with sample data

- File > Export HTML prototype…: one HTML file that works offline in any browser, with
  every frame as a screen, prototype links and Back, forms that show what they would
  send, inline vectors and embedded images.
- Marked lists repeat their row for each sample record: made up on this computer, or
  imported from JSON or CSV (`sampleData`, format 11, undoable). Save sample-data.json to
  fill it in by hand or with an assistant, then import it. The React export uses the same
  records.
- New errors DXH-EXPORT-003 (prototype not exported) and DXH-DATA-001 (sample data
  unreadable).

### Phase 3, milestone 3F: export as React project

- Inspect panel Data section: mark frames and groups as lists, list rows or forms and text
  layers as fields, with a name in code and a kind of sample data (`dataBinding`, format
  11). Undoable.
- File > Export as React project…: a zip with a Vite, React 18 and strict TypeScript
  project. One page per frame (all, or ready for dev), components from components, CSS
  modules per page, a theme from colour styles and variables, a hash router from
  prototype links, and `src/api.ts` with typed get and submit functions that return local
  sample data until connected. 20 frames export in about 0.15 s (target 5 s).
- CI builds an exported 20-screen project with `npm install` and `npm run build`.
- New error DXH-EXPORT-002 (project not exported).

### Phase 3, milestone 3E: save versions and compare

- Inspect panel Versions section: Save version (named, dated), kept on this computer in
  IndexedDB. File > Save with versions writes them into the .dxh (`versions`, format 11);
  opening such a file keeps them.
- Compare versions: a full-window view of one frame from two versions, the current
  design or another .dxh file, side by side or overlaid with a slider, with a list of
  layers added, removed, moved, resized, restyled or with new text. A 1,000-layer frame
  compares well under the 500 ms target.
- New errors DXH-VERSION-001 (version not saved) and DXH-VERSION-002 (file can't be
  compared).

### Phase 3, milestone 3D: export queue and Ready for dev

- Format version 11: frames placed directly on a page can carry a `readyForDev` mark.
  Version 10 files open unchanged.
- Inspect panel: Mark ready for dev (undoable) for top-level frames, with a green badge on
  the canvas, a check in the layers panel and a Show only ready for dev filter.
- Export queue: add selected layers, see what each exports, and export the whole queue as
  one zip (fflate, MIT). 50 frames at 2x zip in about 1.3 s. The queue is kept per design
  on this computer.
- Undo and redo now work in Inspect mode.

### Phase 3, milestone 3C: code snippets

- The Inspect panel has a Code section: CSS, Tailwind, SwiftUI or Jetpack Compose for
  the selected layer, generated locally. Copy code copies it.
- CSS and Tailwind use px or rem. Style and variable names become custom properties with
  the value as fallback (`var(--brand-primary, #0E9F9A)`); SwiftUI and Compose name them in
  comments.
- Auto Layout frames become flexbox, VStack/HStack or Column/Row.

### Phase 3, milestone 3B: Inspect panel values

- The Inspect panel lists size and position (with corner radius, opacity, blend mode and
  Auto Layout sizing), a frame's Auto Layout, typography, fills, strokes and effects.
  Hidden fills and effects are left out.
- Fill, text and effect styles and variables show by name above their values.
- Click any value to copy it; a toast confirms. Colors in Hex, RGB or HSL.
- New error code DXH-INSPECT-001 when the browser blocks the clipboard.

### Phase 3, milestone 3A: Inspect mode and measurements

- A third mode, Inspect (Shift+I or the switch at the top of the right panel), for reading
  a design without changing it. Drawing tools, undo, moving, resizing, deleting and
  dragging in the layers panel are off while it is on.
- Click picks the deepest layer; the panel shows its size and position. Pointing at
  another layer draws red spacing lines with labels, and the panel lists the same
  numbers. Alt measures to the parent frame or group.
- Empty state: "Select a layer to see its measurements and code."

### Phase 2, milestone 2F: scrolling, fixed layers, flows, checks

- Frames can scroll horizontally, vertically or both (Prototype panel, Scrolling). In the
  presentation they scroll with the wheel or by dragging, show thin scroll bars, and stop
  at the end of their content. Frames inside screens can scroll too.
- Layers inside a frame can stay in place while it scrolls.
- "Scroll to" links now scroll the frame to the chosen layer.
- Start flows: add one for the selected frame, rename or remove it in the Prototype panel.
  The presentation has a Flow list, and N / Shift+N switch flows.
- While presenting, the editor behind is out of reach for the keyboard and screen readers.
- Link arrows are drawn in two batches: with 200 arrows in Prototype mode, panning 10,000
  layers went from about 27 to 59 fps in the test browser. The speed test checks this.
- Soak rounds now link two frames and play the link in the presentation.

### Phase 2, milestone 2E: smart animate

- Smart animate matches layers by name and place in the layer list in the two frames, and
  moves each one from its first look to its second: position, size, rotation, opacity,
  corner radius, solid fill colour and strokes. Layers found in only one frame fade out or
  in. Layers inside instances match the same way.
- Works when a link navigates to another screen and when it swaps one overlay for another;
  an overlay that only opens or closes dissolves.
- Speed: 500 layers per frame smart animate at about 61 fps in the test browser (no GPU),
  starting 1 frame after the click (`npm run test:speed`).

### Phase 2, milestone 2D: transitions

- Each link has an Animation: instant, dissolve, move in, move out, push, slide in or
  slide out. Moving kinds have a direction (left, right, up, down). Duration is in
  milliseconds; easing is linear, ease in, ease out, ease in and out, or a custom curve
  (four numbers, as in CSS cubic-bezier).
- The presentation plays them: a new screen replaces the whole view; opening or closing
  an overlay moves only that overlay, and its dimming fades in or out.
- Smart animate dissolves until the next milestone. Back uses the Back link's own
  animation; Backspace, arrow keys and the end of hover or press change instantly.
- Speed: a 1 s push draws at about 54 frames per second in the test browser (no GPU).

### Phase 2, milestone 2C: presentation view

- The play button in the top bar presents the prototype over the whole window, in the same
  tab. It starts at the selected screen, else the page's first start flow, else its first
  frame; a page with no frames says how to add one.
- Links run as you use them: on click, while hovering or pressing (what they show goes
  away when you leave or let go), after a delay, and on a key. Web addresses open in a
  new tab. Overlays show in their position, dim what is behind, and close on an outside
  click when set to.
- A click where nothing is linked briefly highlights the layers you can click.
- Controls: Restart (R), Back (Backspace), arrow keys step through frames, Full screen,
  and Leave (Escape). Device picks a size-only outline (phone, tablet, desktop, social)
  or the frame's own size; it is saved on the page and can be undone.
- Changes move instantly for now; transitions come in the next milestone.

### Phase 2, milestone 2B: triggers and actions

- Each link in the Prototype panel has "When" and "Then" fields. When: on click, while
  hovering, while pressing, after a delay (in ms) or on a key press (click the Key field
  and press the key).
- Then: navigate to, open overlay, swap overlay with, close overlay, back, scroll to (a
  layer on the same screen) or open a web address. Web addresses are checked when you
  leave the field; only https, http and mailto links are accepted.
- Links that open an overlay show its settings: position (center, top, bottom or manual
  X and Y), close when clicking outside, and dim the background. They are saved on the
  overlay frame, so every link to it shows it the same way.
- The + button next to Links adds a link that goes back.

### Phase 2, milestone 2A: prototype mode and links

- Design / Prototype switch at the top of the right panel, or Shift+E.
- In Prototype mode, drag the dot on the right edge of the selected layer to a frame to
  make a link. Links show as curved arrows; the selected layer's are stronger.
- The Prototype panel lists the selected layer's links in plain words, with a button to
  remove each. Adding and removing links can be undone.
- Deleting a frame removes the links that went to it, in the same undo step, and a note
  says how many.
- File format 10: prototype links, frame scrolling and overlay settings, fixed layers,
  start flows and presentation settings (FORMAT.md, "Prototype"). Version 9 files open
  unchanged.
- The Properties title above the right panel is replaced by the mode switch.

### Phase 1, milestone 1I: verification

- New input-delay test: drags a frame and nudges 100 frames in a 10,000-layer design and
  reports how long each move takes to appear (`npm run test:speed`).
- Faster with big designs: the layers panel no longer builds rows for layers inside
  closed frames, and it scrolls instead of stretching the window. Panning 10,000 layers
  went from about 40 to 60 fps in the test browser, and a 50 MB file opens in 0.9 s
  instead of 1.6 s.
- The soak test now also draws, types, moves, undoes, exports and deletes layers in every
  round.
- HELP.md starts with a short guide to drawing, layers, components, import and export.

### Phase 1, milestone 1H: import and export

- Export: the new Export section at the bottom of the properties panel lists a layer's
  export settings (PNG or JPG at 1x to 4x, SVG or PDF, and a file name ending such as
  "@2x"). With no settings, Export makes a PNG at 1x. Settings are saved in the file.
- SVG export writes clean, readable SVG: real paths, gradients, embedded images, shadows
  and blurs as filters, frame clipping and masks. Text stays editable, or turns into
  outlines (same look in every app) with "Turn text into outlines".
- PDF export writes a vector PDF: shapes and text as paths. Looks PDF can't draw as
  vectors (gradients, images, shadows, blurs, blend modes) are placed as sharp 2x
  pictures of that layer.
- Copy as SVG (Edit menu, Ctrl+Alt+C) puts the selected layer on the clipboard as SVG.
- Import (File menu, Ctrl+Shift+K, or drop files on the canvas): PNG, JPG and WebP become
  image rectangles; SVG becomes a frame of editable vectors, text and images; PDF pages
  become frames with their paths, pictures and text. Anything that looks different is
  listed in an import report.
- Paste SVG text or an image copied from another app to import it.
- File format version 9 (see FORMAT.md).

### Phase 1, milestone 1G: components, styles and variables

- Components: Ctrl+Alt+K (or Create component) makes a component from a frame or from
  the selection. Insert instances from the new Assets panel (next to Layers). Changes to
  the component show in every instance; changes made to an instance are kept as its own
  until Reset changes. Detach turns an instance back into plain layers.
- Component properties: select a layer inside a component to let instances show or
  hide it, or change its text. Instances get a checkbox or text field for each.
- Variants: select components and choose Combine as variants. Instances get a picker
  for each variant property (names like "Size=Large, State=Hover").
- Styles: Create style in the Fill, Text or Effects section saves the look; pick it for
  other layers. Editing a style changes every layer that uses it; editing a linked layer
  by hand detaches it. Rename and delete styles in Assets.
- Variables: add color and number variables and modes (such as light and dark) in
  Assets. Link fill, stroke, opacity, corner radius, size, gap or padding to a variable
  in the Variables section, and pick a frame's mode to switch everything inside it.
- File format version 8 (see FORMAT.md).

### Phase 1, milestone 1F: layout

- Align and distribute: buttons at the top of the properties panel, or Alt+A, D, W, S
  (left, right, top, bottom), Alt+H and Alt+V (centers), Alt+Shift+H and Alt+Shift+V
  (distribute). One layer aligns to its frame; several align to each other.
- Constraints: layers in a frame can stay pinned left, right, to both sides, centered or
  scale when the frame is resized (Constraints and resizing section).
- Auto Layout: Shift+A wraps the selection in a frame that places its layers in a row or
  column, guessing direction and gap from where they are. Set direction, wrap, gap,
  padding and alignment in the Auto Layout section. Width and height can be fixed, hug
  contents or fill the frame. Drag a layer inside an Auto Layout frame to reorder it.
- File format version 7 (see FORMAT.md).

### Phase 1, milestone 1E: text and fonts

- Text tool (T): click and type for a line that grows as you type, or drag a box for
  text that wraps at its width. Double-click a text layer (or press Enter) to edit it;
  Escape finishes. Click inside the text to move the caret, drag to select.
- New Text section in the properties panel: font, weight, italic, size, line height
  (empty means the font's own), letter spacing, horizontal and vertical alignment, and
  box sizing (auto width, auto height, fixed size). Resizing a text box by hand switches
  it to wrapping or a fixed size.
- Fonts: IBM Plex Sans and Mono are built in. Add TTF, OTF or WOFF files with Add font
  files (they are kept for your next visit), or, in Chrome and Edge, list the fonts on
  your computer with Use fonts on this computer.
- Fills, gradients, images, strokes and drop shadows work on text.
- Opening a design with fonts you don't have shows which are missing and lets you
  replace them in one step; until then that text is shown in IBM Plex Sans.
- File format version 6 (see FORMAT.md). New error codes DXH-FONT-001 to 003 (HELP.md).

### Phase 1, milestone 1D: vectors

- Pen tool (P): click to place corner points, drag to pull out curve handles. Click the
  first point to close the path; Enter, Escape or another tool finishes it open.
- Pencil tool (Shift+P): draw freehand. The stroke is simplified and smoothed into a few
  curved points.
- Point editing: double-click a path (or select it and press Enter) to show its points.
  Drag a point to move it, select a point to show its handles and drag them to reshape
  the curve, and press Delete to remove a point. Escape or Enter ends editing.
- Union, subtract, intersect and exclude (Edit menu) combine two or more selected
  layers into one vector layer. Subtract takes the upper layers away from the bottom one.
- Flatten (Ctrl/Cmd+E) turns shapes, lines and groups into one editable vector layer.
- Use as mask (Edit menu): the bottom selected layer becomes a mask, and the layers above
  it show only inside its shape. Selecting the mask and choosing the command again turns
  it off.
- File format version 5 (see FORMAT.md).

### Phase 1, milestone 1C: layers, pages and editing

- The layers panel shows the pages of the design and the layers of the current page as
  a tree, front-most first. Click to select (Shift and Ctrl/Cmd add), double-click to
  rename, use the eye and lock buttons to hide or lock, and drag rows to reorder layers
  or move them into a frame or group. Long pages stay fast because only visible rows are
  drawn.
- Pages: add, rename, delete and switch. Each page remembers where the view was.
- Groups (Ctrl/Cmd+G, ungroup with Ctrl/Cmd+Shift+G). A group's box always fits its
  layers; resizing a group scales them.
- Copy, cut, paste and duplicate (Ctrl/Cmd+C, X, V, D). Copies also go to the system
  clipboard, so they can be pasted into another DXH Studio window.
- Bring forward, send backward, bring to front, send to back (Ctrl/Cmd+] and [, with
  Shift for front and back). Hide or show the selection (Ctrl/Cmd+Shift+H) and lock it
  (Ctrl/Cmd+Shift+L).
- New Edit menu. Undo and Redo name the change they take back, such as "Undo paste".
- Keyboard shortcuts dialog (Ctrl/Cmd+/ or Edit > Keyboard shortcuts).
- File format version 4 (see FORMAT.md).

### Phase 1, milestone 1B: shapes and properties

- New tools: ellipse (O), polygon, star, line (L) and arrow (Shift+L). Lines snap to 45°
  with Shift.
- With the frame tool on, the properties panel lists frame sizes for phones, tablets,
  desktops, paper and social posts.
- The properties panel edits position, size, rotation, corner radius, points, opacity
  and blend mode; fills (solid, linear and radial gradients, images); strokes (inside,
  center or outside, arrow ends on lines); drop and inner shadows, layer blur and
  background blur. Every change can be undone.
- File format version 3 (see FORMAT.md). Older files are upgraded when opened.
- A harmless browser notice ("ResizeObserver loop") was shown as an unexpected problem.
  It is no longer reported.

### Fixed

- Dialogs and menus closed while still fading in or out are now freed from memory. React
  Aria kept them until their animation ended, which Chrome did not always report.

### Soak test fix

- The 20-minute soak test passed on some GitHub runs and failed on others. The cause was
  the test's own measuring tool (Chrome DevTools kept every removed element it had
  counted, and Playwright made Chrome keep closed dialogs), not DXH Studio. Each count now
  uses a fresh DevTools session, and the soak finds buttons without the lookup that
  triggers that Chrome cache. Its final check counts only elements DXH Studio itself keeps
  alive, from a memory snapshot.

### Phase 1, milestone 1A: canvas and selection

- Draw frames (F) and rectangles (R): drag to draw, or click for a 100 × 100 layer.
  Shift draws a square, Alt draws from the center. Drawing inside a frame puts the new
  layer in it, and frames clip what is inside them.
- Move tool (V): click to select, Shift-click to add, Ctrl/Cmd-click to reach a layer deep
  inside frames, drag on empty canvas to select with a box. Drag to move, drag the handles
  to resize (Shift keeps the ratio, Alt resizes from the center), drag just outside a corner
  to rotate (Shift snaps to 15°). Arrow keys nudge by 1 (Shift: 10). Delete removes.
- Smart guides: edges and centers snap to nearby layers, with pink guide lines.
- Pan with the hand tool (H), Space-drag, the middle button or the wheel; zoom with
  Ctrl/Cmd + wheel, + and −, Shift+0 (100%), Shift+1 (fit) and Shift+2 (selection).
  The zoom button in the status bar opens the same commands and view options.
- Rulers (Shift+R), pixel grid from 800% (Ctrl/Cmd+'), layout grids (Shift+G), snap to
  whole pixels.
- Every drag is one undo step. Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y redoes.
- File format version 2 (see FORMAT.md). Version 1 files are upgraded when opened.
- Speed: the canvas draws only what changed or what is in view, a pan draws only the new
  edges, and frames clip their children in one step. New test: 10,000 layers pan and zoom.
- Fixed: clicks on the canvas were ignored for a moment after a message appeared.
- Fixed: one mouse-wheel notch could zoom in more than 7×.
- The properties panel for these layers arrives in milestone 1B, the layers panel in 1C.

### Phase 0, step 12: performance and soak tests

- Performance tests: the app is ready in under 2 seconds and a 50 MB design opens in under
  3 seconds.
- Soak test that repeats renaming, saving, autosave, theme changes, settings and
  reopening files, and checks memory, page size and errors. 20 minutes in CI (by hand or
  weekly), 8 hours locally with `npm run soak:local`.
- Fixed: closing a design kept its canvas and editor in memory. The canvas now releases its
  WebGL context when closed.
- Fixed: saving many times in a row queued up a "Saved" message for each save. A new
  success message now replaces the previous one.

### Phase 0, step 11: offline app and new name

- The app is now called **DXH Studio**. The `.dxh` file format keeps its name.
- Works fully offline after the first visit, including the canvas engine. It can be
  installed from Chrome or Edge as a desktop app.
- When a new version is ready, DXH Studio asks before reloading and autosaves first.
- Clear message when offline support can't be turned on (DXH-APP-004).
- The main window, settings and file reading load in smaller pieces so the app starts faster.

### Phase 0, step 10: settings

- Settings dialog with Appearance (theme, remembered between visits), Storage (usage,
  remove autosaved copies, clear recent files) and Error log (time, code, message,
  Copy details, Clear error log).
- Clear messages when copying fails (DXH-APP-003) or settings can't be saved (DXH-STORE-004).

### Phase 0, step 9: autosave and crash recovery

- Autosave every 30 seconds, when the tab loses focus or is hidden, and before risky file
  actions. The status bar shows the last autosave time.
- After a crash or a closed tab, DXH Studio offers to restore the work (Restore my work /
  Start fresh).
- Clear messages when autosave can't save (DXH-STORE-001 storage full, DXH-STORE-002) or
  saved work can't be restored (DXH-STORE-003).

### Phase 0, step 8: new, open, save and recent files

- Start screen with Create new design, Open .dxh file and recent files (newest 20).
- File menu and shortcuts: Open (Ctrl/Cmd+O), Save (Ctrl/Cmd+S), Save as
  (Shift+Ctrl/Cmd+S), New design, Close design.
- Chrome and Edge save back to the same file; Safari and Firefox download a copy.
- Unsaved changes are never dropped without asking.
- Files are read in a background worker so large files don't freeze the window.
- Clear messages for files that can't be read, saved, or found (DXH-FILE-001, 006, 007, 008).

### Phase 0, step 7: app shell and empty states

- Main window: top bar with logo, editable document name and theme button; layers panel;
  canvas; properties panel; status bar with saved state, offline state and zoom.
- The canvas is drawn by CanvasKit on the GPU (software fallback), in a theme-matched
  color. CanvasKit loads separately so the window appears first.
- Empty layers and properties panels explain why they are empty and what to do next.
- Renaming the document is an undoable command; an empty name is explained under the field.
- If the canvas cannot start, DXH-RENDER-001 explains how to fix it.

### Phase 0, step 6: .dxh format

- Published JSON Schema (`schema/dxh.schema.json`) and FORMAT.md describing every field.
- Opening checks the JSON, upgrades older versions, validates against the schema and
  checks layer links. Problems name the line and say what to fix (DXH-FILE-002 to 005);
  a bad file never crashes DXH Studio.
- Files are written as pretty-printed JSON.

### Phase 0, step 5: document model and commands

- The document is plain data with stable IDs; layers are kept in one flat map so real-time
  sync can be added later.
- Every change is a command with do and undo; undo history keeps 500 steps.
- Unsaved changes are tracked so DXH Studio knows when to remind you to save.

### Phase 0, step 4: error log and messages

- Every problem is recorded with a code, time, plain message and technical details, in a
  saved error log (newest 500 kept) and a list for the current session.
- Problems nothing else handled are caught and shown as a toast (DXH-APP-001).
- A crashed view shows a calm message with **Reload DXH Studio** instead of a blank screen
  (DXH-APP-002).
- If the error log itself cannot be saved, that is reported too (DXH-LOG-001).
- Shared problem message with "Show details"; HELP.md lists every error code.

### Phase 0, step 3: platform adapter

- One platform adapter for files, assets and storage, so a desktop version can reuse every
  feature.
- Chrome and Edge open and save files in place; Safari and Firefox use upload and download.
- Large assets stored in the browser's private file system.
- Storage usage reporting and a request that the browser keeps DXH Studio's data.
- All platform failures reported as one error type with a plain-language kind.

### Phase 0, step 2: theme, fonts, accent and logo

- React Spectrum with a DXH Studio theme: dark by default, light optional, medium scale.
- IBM Plex Sans and Plex Mono bundled in the app (no network needed) and used everywhere
  in place of Spectrum's default font.
- DXH Studio teal accent (#0E9F9A) on buttons, focus rings and selection; informative messages
  stay blue.
- DXH Studio logo as an app component and tab icon; theme switch button.

### Phase 0, step 1: project setup

- Vite, React 18 and strict TypeScript project.
- ESLint rules for the code style (file and function size, no `any`, no magic numbers,
  no TODO comments), Prettier formatting.
- Vitest unit tests and Playwright end-to-end tests.
- GitHub Actions CI: lint, formatting, type-check, unit tests, build, end-to-end tests.
- DXH Studio logo used as the browser tab icon.
