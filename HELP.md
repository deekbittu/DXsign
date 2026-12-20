# DXsign help

Every error message in DXsign shows a short code, such as `DXH-APP-001`. Search this file
for the code to see what causes it and how to fix it. Settings → Error log lists recent
problems with their codes and a "Copy details" button.

## Error codes

### DXH-APP-001: DXsign ran into a problem it didn’t expect

- **Cause:** a part of DXsign failed in the background and no other message covered it.
- **Your work:** your open work has not been changed.
- **Fix:** keep working. If something looks wrong, save a copy with Save as, then reload
  DXsign. Copy the details from Settings → Error log if you want the problem fixed.

### DXH-APP-002: This part of DXsign stopped working

- **Cause:** a panel or view crashed while drawing itself.
- **Your work:** your last autosave is kept and is offered when DXsign starts again.
- **Fix:** press **Reload DXsign**.

### DXH-APP-003: The details couldn’t be copied

- **Cause:** the browser refused clipboard access.
- **Your work:** not affected.
- **Fix:** allow clipboard access for DXsign in the browser's site settings, then press
  **Copy details** again.

### DXH-FILE-001: This file couldn’t be read

- **Cause:** the browser could not read the file. It may have been moved, deleted, or
  DXsign was not allowed to open it.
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

### DXH-FILE-004: Made with a newer version of DXsign

- **Cause:** the file uses a newer format version than this copy of DXsign knows.
- **Your work:** your current work is still open, and the file was not changed.
- **Fix:** reload DXsign while online so it updates, then open the file again.

### DXH-FILE-005: This isn’t a DXsign file

- **Cause:** the file is JSON, but not a DXsign document (no `formatVersion`).
- **Your work:** your current work is still open.
- **Fix:** choose a file that ends in `.dxh`.

### DXH-FILE-006: This file couldn’t be saved

- **Cause:** the browser could not write the file, for example because the disk is full or
  the file is locked by another app.
- **Your work:** still open in DXsign and kept in autosave.
- **Fix:** press **Retry save**. If it fails again, use **Save as…** to choose another place.

### DXH-FILE-007: DXsign wasn’t allowed to use this file

- **Cause:** the browser's permission to read or change the file was refused.
- **Your work:** still open in DXsign and kept in autosave.
- **Fix:** try again and choose **Allow** when the browser asks, or use **Save as…**.

### DXH-FILE-008: This recent file can’t be found

- **Cause:** the file was moved, renamed or deleted since it was last opened.
- **Your work:** not affected.
- **Fix:** choose the file again with **Open .dxh file**. It is added back to Recent files.
  Remove the old entry with the × button.

### DXH-STORE-001: Autosave stopped because browser storage is full

- **Cause:** the browser has no space left for DXsign's autosaved copies.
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
- **Your work:** not affected. The setting works until DXsign restarts.
- **Fix:** free up space in Settings → Storage, then change the setting again.

### DXH-RENDER-001: The canvas couldn’t start

- **Cause:** the browser could not start CanvasKit, the drawing engine. This usually means
  WebGL or WebAssembly is turned off, or the graphics driver is blocked.
- **Your work:** safe. Nothing in your document was changed.
- **Fix:** press **Reload DXsign**. If it keeps happening, turn on hardware acceleration in
  the browser's settings (Chrome and Edge: Settings → System), then reload again.

### DXH-LOG-001: Problems can’t be saved to the error log

- **Cause:** the browser refused to store the error log, usually because storage is full
  or blocked (for example in some private browsing modes).
- **Your work:** not affected. Problems from this session are still listed.
- **Fix:** free up space in Settings → Storage, then reload DXsign.
