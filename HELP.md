# DXH Studio help

Every error message in DXH Studio shows a short code, such as `DXH-APP-001`. Search this file
for the code to see what causes it and how to fix it. Settings → Error log lists recent
problems with their codes and a "Copy details" button.

## Using DXH Studio

DXH Studio runs in your browser and works offline. Your work is autosaved in the browser;
press Ctrl+S (Cmd+S on a Mac) to save it to a `.dxh` file. Press Ctrl+/ to see every
keyboard shortcut. On a Mac, use Cmd where this guide says Ctrl.

### Drawing

- Tools: Move (V), Hand (H), Frame (F), Rectangle (R), Oval (O), Line (L), Arrow
  (Shift+L), Pen (P), Pencil (Shift+P) and Text (T). Polygon and Star are in the toolbar.
- Drag to draw. Hold Shift to keep the shape square, and Alt to draw from the center.
- Frames hold other layers and can clip them. Pick a frame size preset in the properties
  panel, by size.
- Double-click a vector (or press Enter) to edit its points. Union, subtract, intersect and
  exclude are in the properties panel; Ctrl+E flattens a shape into one vector.

### Changing layers

- The properties panel on the right changes the selected layers: position and size,
  fills (solid, gradient or image), strokes, shadows, blurs, blend mode and text.
- The layers panel on the left lists the page's layers, front-most first. Drag rows to
  reorder them, use the eye and lock buttons, and double-click a name to rename it.
- Ctrl+G groups, Ctrl+Shift+G ungroups, Ctrl+D duplicates, Ctrl+Z undoes (up to 500
  steps) and Ctrl+Shift+Z redoes.
- Alt+A, Alt+D, Alt+W and Alt+S align left, right, top and bottom; Alt+H and Alt+V center.
  Shift+A wraps the selection in an Auto Layout frame that places its layers in a row or
  column.

### Components, styles and variables

- "Create component" (Ctrl+Alt+K) turns a layer into a component. Copies of it (instances)
  follow changes to the component, and keep the changes you make to them.
- The Assets tab in the left panel lists the design's components, color and text styles,
  and variables.

### Prototypes

- Press Shift+E, or pick Prototype at the top of the right panel.
- Select a layer, then drag the dot on its right edge to a frame. The Prototype panel lists
  the layer's links; the minus button removes one.
- Each link has When (click, hover, press, delay, key) and Then (navigate, overlays, back,
  scroll to, open a web address) fields. The + button adds a link that goes back.
- Press the play button in the top bar to present the prototype in this tab. It starts at
  the screen you selected, or the page's first frame. Click to follow links; a click where
  nothing is linked briefly highlights what you can click. R restarts, Backspace goes
  back, arrow keys step through the page's frames, Escape leaves. Pick a device size to
  show the screen in a simple outline; Full screen hides the browser around it.
- Animation (under each link) sets how the change looks: Instant, Dissolve, Move in, Move
  out, Push, Slide in or Slide out, with a direction for the moving kinds, a duration in
  milliseconds and an easing. Custom curve takes the four numbers of a CSS cubic-bezier.
- Smart animate moves layers that have the same name (at the same place in the layer list)
  in both frames: position, size, rotation, opacity, corner radius, fill colour and stroke
  change smoothly. Layers only one frame has fade out or in. Rename layers to match them.
- To make a frame scroll, select it in Prototype mode and pick a Scroll direction. In the
  presentation it scrolls with the wheel or by dragging when its content goes past its
  edges. Tick "Stay in place when the frame scrolls" on a layer (a header, a tab bar) to
  keep it still. A "Scroll to" link scrolls its frame to the chosen layer.
- Start flows: select a frame and press + next to Start flows. Rename a flow in its name
  field. The presentation starts at the first flow (unless a screen is selected); pick
  another in the Flow list, or press N and Shift+N.

### Inspect (developer handoff)

- Press Shift+I, or pick Inspect at the top of the right panel. Nothing can be moved or
  changed in Inspect mode; only the move and hand tools work.
- Click a layer to see its size and position. Clicks pick the deepest layer under the
  pointer.
- With a layer selected, point at another layer: red lines show the space between them,
  and the panel lists the same numbers. Hold Alt to measure to the selected layer's
  parent frame or group instead.
- The panel lists the layer's size and position, Auto Layout, typography, fills, strokes
  and effects. Padding is written top, right, bottom, left, as in CSS. When a value comes
  from a style or variable, its name is shown above the value.
- Click any value to copy it. Pick Hex, RGB or HSL under Color format.
- The Code section at the bottom writes the selected layer as CSS, Tailwind, SwiftUI or
  Jetpack Compose, made on your computer. CSS and Tailwind can use px or rem (16 px).
  Values from styles and variables use their names: CSS and Tailwind as custom
  properties with the value as fallback, SwiftUI and Compose in comments. Press Copy code
  to copy it all. An Auto Layout frame gives its stack with a note of how many children
  it has; select a child to get its own code.
- Select a frame placed directly on the page and press Mark ready for dev when its design
  is finished. A green Ready for dev badge shows above it on the canvas and a check in the
  layers panel; Show only ready for dev (above the layer list) hides everything else.
  Ctrl+Z takes the mark back. Undo and redo work in Inspect mode for this reason.
- The Export queue at the bottom of the panel collects layers to export together. Select
  layers and press Add to export queue; each layer uses its own export settings (or PNG
  at 1x). Export as zip saves every file in one zip where you choose. The queue is kept
  on this computer for each design and is not saved in the .dxh file.
- Under Versions, type a name (or leave it empty for "Version 1", "Version 2", ...) and
  press Save version to keep the design as it is now. Versions stay on this computer;
  File > Save with versions also writes them into the .dxh file, and opening that file
  on another computer brings them along.
- Compare versions opens a full-window view: pick Before and After (a version, the
  current design, or another file with Compare with a .dxh file) and a frame. See the two
  side by side, or choose Overlay and drag Show after to uncover the newer one. The list
  on the right names the layers that were added, removed, moved, resized, restyled or
  had their text changed. Layers are matched by ID, or by their names inside the frame
  when comparing two different files.
- The Data section marks what the React project export should connect to an API. Pick a
  frame or group and set Use as to List (its rows repeat over data), List row (the row
  that repeats) or Form; pick a text layer inside it and set Use as to Field, then give
  it a Name in code and the kind of Sample data it shows. Ctrl+Z takes marks back.
- File > Export as React project… saves a zip with a React and TypeScript project: one
  page per frame (all frames on the page, or only those marked ready for dev), your
  components, a theme from colour styles and variables, links between screens from the
  prototype, and `src/api.ts` with a typed function for each marked list and form. The
  functions return made-up sample data until you set `USE_SAMPLE_DATA` to `false` and
  `BASE_URL` to your server. Unzip it and run `npm install` and `npm run dev` in the
  folder. Constraints and prototype animations are not exported.
- File > Export HTML prototype… saves one HTML file that opens in any browser, with no
  internet: every frame is a screen, prototype links and Back work, forms show what they
  would send, and marked lists are filled with sample data. Under Sample data, each list
  shows made-up records until you import your own: press Import JSON or CSV… (a CSV file
  needs a first row of field names and goes into the list picked under List for a CSV
  file). For realistic records, press Save sample-data.json, fill it in yourself or give
  it to an assistant such as Claude in chat and ask for realistic records in the same
  shape, then import the result. Imported records are saved in the .dxh file, the React
  project export uses them too, and Use made-up data (or Ctrl+Z) takes them out.
- Press Shift+I again to go back to Design mode.

### Whiteboards

- Press Create new board on the start screen, or File > New board. A board has its own
  tools: Move (V), Sticky note (S), Text (T) and Hand (H). It has no Prototype or Inspect
  mode.
- An empty board says so; press Add sticky note to add one in the middle of the view. With
  the Sticky note tool, click where the note should go. Type straight away; Escape
  finishes. Double-click a note (or press Enter) to change its text. The text gets smaller
  as you write more, so it always fits.
- Select one note to see + buttons on its four sides: each adds a note of the same size
  and color on that side. Hold Alt and drag any layer to drag a copy instead.
- The Sticky note section in the properties panel changes the paper color of the selected
  notes; new notes use the last color you picked. Notes are named after their text in the
  Layers panel.
- Shape (R): drag to draw a shape, or click for one at the standard size, and type its
  text. The Shape section switches the outline (rectangle, rounded rectangle, ellipse,
  diamond, triangle, speech bubble) and the fill; new shapes use the last ones you picked.
- Connector (C): drag from one element to another. Point at an element to see a dot on
  each side: starting or ending on a dot attaches to that side, anywhere else the
  connector uses the side facing the other end. Connectors follow elements as they move.
  The Connector section sets the path (straight, elbow, curved), arrowheads and a label.
- Section (Shift+S): drag to draw a titled area. Elements already inside it join it, and
  so does anything you drag into it; drag an element out to take it out. Moving the
  section moves everything in it. The Section panel sets the title and color.
- Stamp (E): click to put a stamp (thumbs up, heart, star, check, question, +1) on the
  board. Pick the stamp in the right panel; each stamp keeps your name from Settings.
- Marker (M) and highlighter (Shift+M): drag to draw freehand. Highlighter ink is wide,
  see-through and stays behind notes. Pick the color in the right panel.
- Table (toolbar): click to add a 3 × 3 table with a header row. Double-click a cell to
  type in it. The Table panel sets how many rows and columns it has.
- Voting (dot button, top right): set "Voting as" and the votes each person has, then
  Start voting. Click notes or shapes to vote; Shift+click takes a vote back. Vote counts
  show on the notes, and the results are listed most votes first. End voting to go back
  to selecting; Clear votes removes them all.
- Templates: on an empty board, Use a template; any time, File > Insert template…. Pick
  Brainstorm, Retro, Flowchart or User journey; it is added in the middle of the view.
- Copying between boards and designs: board elements pasted into a design become plain
  layers (a note stays a colored frame with text, but no longer acts as a note). Design
  layers pasted into a board stay as they are. Connectors copied with the elements they
  join stay joined to the copies.
- Timer (clock button, top right): set the minutes and start. The time left shows in the
  top bar; when it is up, a chime plays (unless muted) and a message says so.
- Settings > Whiteboard > Your name signs new notes with your name (kept on this device
  only). Leave it empty for unsigned notes.

### Import and export

- File > Import (Ctrl+Shift+K), or drop files on the canvas: PNG, JPG, WebP, SVG and PDF.
  If something looks different from the original, an import report lists it.
- Paste SVG code or a copied image straight onto the canvas.
- The Export section at the bottom of the properties panel exports the selected layer as
  PNG or JPG (1x to 4x), SVG or PDF. Edit > Copy as SVG (Ctrl+Alt+C) copies it as SVG.

## Error codes

### DXH-APP-001: DXH Studio ran into a problem it didn’t expect

- **Cause:** a part of DXH Studio failed in the background and no other message covered it.
- **Your work:** your open work has not been changed.
- **Fix:** keep working. If something looks wrong, save a copy with Save as, then reload
  DXH Studio. Copy the details from Settings → Error log if you want the problem fixed.

### DXH-APP-002: This part of DXH Studio stopped working

- **Cause:** a panel or view crashed while drawing itself.
- **Your work:** your last autosave is kept and is offered when DXH Studio starts again.
- **Fix:** press **Reload DXH Studio**.

### DXH-APP-003: The details couldn’t be copied

- **Cause:** the browser refused clipboard access.
- **Your work:** not affected.
- **Fix:** allow clipboard access for DXH Studio in the browser's site settings, then press
  **Copy details** again.

### DXH-APP-004: Offline support couldn’t be turned on

- **Cause:** the browser blocked the service worker, for example because site data is
  turned off or the page is in a private window.
- **Your work:** not affected.
- **Fix:** reload DXH Studio while online. If it keeps happening, allow site data for
  DXH Studio in the browser's settings.

### DXH-IMG-001: This image couldn’t be used as a fill

- **Cause:** the chosen file is not a PNG, JPG or WebP image, is larger than 20 MB, or is
  damaged.
- **Your work:** safe. The layer keeps the fill it had.
- **Fix:** choose a PNG, JPG or WebP image under 20 MB. If the image opens in other apps,
  save it again as PNG and choose it once more.

### DXH-FILE-001: This file couldn’t be read

- **Cause:** the browser could not read the file. It may have been moved, deleted, or
  DXH Studio was not allowed to open it.
- **Your work:** your current work is still open.
- **Fix:** check that the file still exists, then choose it again with Open.

### DXH-FILE-002: This file couldn’t be opened (JSON problem)

- **Cause:** the file is not valid JSON. The message names the line, for example a
  missing comma, a missing quote, or a comment.
- **Your work:** your current work is still open, and the file was not changed.
- **Fix:** open the file in a text editor or AI tool, fix the line shown, save it, and
  open it again. FORMAT.md lists the JSON rules.

### DXH-FILE-003: Part of the file doesn’t follow the .dxh format

- **Cause:** the file is valid JSON, but a property is missing, misspelled, has the wrong
  kind of value, or refers to a layer that doesn’t exist. The message names the line and
  the property.
- **Your work:** your current work is still open, and the file was not changed.
- **Fix:** fix the line shown. FORMAT.md explains every property.

### DXH-FILE-004: Made with a newer version of DXH Studio

- **Cause:** the file uses a newer format version than this copy of DXH Studio knows.
- **Your work:** your current work is still open, and the file was not changed.
- **Fix:** reload DXH Studio while online so it updates, then open the file again.

### DXH-FILE-005: This isn’t a DXH Studio file

- **Cause:** the file is JSON, but not a DXH Studio document (no `formatVersion`).
- **Your work:** your current work is still open.
- **Fix:** choose a file that ends in `.dxh`.

### DXH-FILE-006: This file couldn’t be saved

- **Cause:** the browser could not write the file, for example because the disk is full or
  the file is locked by another app.
- **Your work:** still open in DXH Studio and kept in autosave.
- **Fix:** press **Retry save**. If it fails again, use **Save as…** to choose another place.

### DXH-FILE-007: DXH Studio wasn’t allowed to use this file

- **Cause:** the browser's permission to read or change the file was refused.
- **Your work:** still open in DXH Studio and kept in autosave.
- **Fix:** try again and choose **Allow** when the browser asks, or use **Save as…**.

### DXH-FILE-008: This recent file can’t be found

- **Cause:** the file was moved, renamed or deleted since it was last opened.
- **Your work:** not affected.
- **Fix:** choose the file again with **Open .dxh file**. It is added back to Recent files.
  Remove the old entry with the × button.

### DXH-STORE-001: Autosave stopped because browser storage is full

- **Cause:** the browser has no space left for DXH Studio's autosaved copies.
- **Your work:** your current work is still open.
- **Fix:** press **Save as file** to save it now, then remove old files in
  Settings → Storage. Autosave starts again by itself.

### DXH-STORE-002: Autosave couldn’t save a copy of your work

- **Cause:** browser storage refused the autosave (for example in some private modes).
- **Your work:** your current work is still open.
- **Fix:** press **Save as file**. Autosave keeps trying every 30 seconds.

### DXH-STORE-003: Autosaved work couldn’t be restored

- **Cause:** the autosaved copy was damaged, so it could not be read.
- **Your work:** files you saved yourself are not affected.
- **Fix:** start a new design or open a file. The saved text is in the error log details
  (Settings → Error log → Copy details) if you need to recover anything by hand.

### DXH-STORE-004: Settings couldn’t be saved

- **Cause:** browser storage refused to save a setting, such as the theme.
- **Your work:** not affected. The setting works until DXH Studio restarts.
- **Fix:** free up space in Settings → Storage, then change the setting again.

### DXH-RENDER-001: The canvas couldn’t start

- **Cause:** the browser could not start CanvasKit, the drawing engine. This usually means
  WebGL or WebAssembly is turned off, or the graphics driver is blocked.
- **Your work:** safe. Nothing in your document was changed.
- **Fix:** press **Reload DXH Studio**. If it keeps happening, turn on hardware acceleration in
  the browser's settings (Chrome and Edge: Settings → System), then reload again.

### DXH-FONT-001: Fonts you added earlier couldn’t be loaded

- **Cause:** font files you uploaded are kept in the browser's private storage, and the
  browser couldn't read them at start-up.
- **Your work:** safe. Text in those fonts is shown in IBM Plex Sans until they load.
- **Fix:** reload DXH Studio. If it keeps happening, add the font files again from the Text
  section of the properties panel.

### DXH-FONT-002: Some files couldn’t be added as fonts

- **Cause:** a chosen file isn't a font, or is in a format DXH Studio can't read (such as
  WOFF2 or a font collection).
- **Your work:** not changed.
- **Fix:** choose font files in TTF, OTF or WOFF format.

### DXH-FONT-003: The fonts on this computer couldn’t be listed

- **Cause:** the browser didn't allow DXH Studio to list installed fonts, or the user chose
  Block. Only Chrome and Edge can list installed fonts.
- **Your work:** not changed.
- **Fix:** try again and choose **Allow**, or add font files instead.

### DXH-EXPORT-001: The layer couldn’t be exported

- **Cause:** drawing the layer into the chosen format failed, usually because it is very
  large or the browser ran short of memory.
- **Your work:** safe; nothing in the design changed.
- **Fix:** try again, export a smaller part of the design, or choose another format.

### DXH-EXPORT-002: The React project couldn’t be exported

- **Cause:** writing the project's files or saving the zip failed, usually because the
  disk is full or the browser ran short of memory.
- **Your work:** safe; nothing in the design changed.
- **Fix:** try again, or export fewer frames, such as only the frames marked ready for dev.

### DXH-EXPORT-003: The HTML prototype couldn’t be exported

- **Cause:** writing the prototype file or saving it failed, usually because the disk is
  full or the browser ran short of memory.
- **Your work:** safe; nothing in the design changed.
- **Fix:** try again, or export fewer screens, such as only the frames marked ready for dev.

### DXH-DATA-001: The sample data file couldn’t be read, so nothing was imported

- **Cause:** the file isn't valid JSON shaped like sample-data.json (list names with
  lists of records), or the CSV file has no header row.
- **Your work:** not changed.
- **Fix:** save sample-data.json to see the expected shape, or give the CSV file a first
  row of field names.

### DXH-IMPORT-001: The file couldn’t be read, so nothing was imported

- **Cause:** the file is damaged, or it isn't a PNG, JPG, WebP, SVG or PDF file.
- **Your work:** not changed.
- **Fix:** check that the file opens in another app, then import it again.

### DXH-IMPORT-002: The file is too large to import

- **Cause:** the file is over 100 MB.
- **Your work:** not changed.
- **Fix:** import a smaller file, or split the PDF into smaller files first.

### DXH-INSPECT-001: The value couldn’t be copied to the clipboard

- **Cause:** the browser didn’t let DXH Studio write to the clipboard when you clicked a
  value in the Inspect panel.
- **Your work:** your work is not affected.
- **Fix:** allow clipboard access for DXH Studio in your browser’s site settings, then
  click the value again.

### DXH-VERSION-001: The version couldn’t be saved

- **Cause:** the browser’s storage for DXH Studio is full or unavailable, so Save version
  couldn’t keep the copy.
- **Your work:** your work is safe. The design itself was not changed.
- **Fix:** free up space in Settings → Storage, then press Save version again.

### DXH-VERSION-002: That file couldn’t be compared

- **Cause:** the file you chose under Compare with a .dxh file isn’t a .dxh file DXH Studio
  can read.
- **Your work:** your work has not been changed.
- **Fix:** choose a .dxh file that opens in DXH Studio. Open it on its own first to see
  what is wrong with it.

### DXH-LOG-001: Problems can’t be saved to the error log

- **Cause:** the browser refused to store the error log, usually because storage is full
  or blocked (for example in some private browsing modes).
- **Your work:** not affected. Problems from this session are still listed.
- **Fix:** free up space in Settings → Storage, then reload DXH Studio.
