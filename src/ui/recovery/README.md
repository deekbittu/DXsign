# ui/recovery

Autosave and crash recovery, so work is never lost.

- `useAutosave.ts` (active in the editor) saves a copy of unsaved work every 30 seconds,
  when the tab loses focus or is hidden, and before the tab closes. It also asks the
  browser to warn before closing a tab with unsaved changes. All timers and listeners are
  removed when the editor closes.
- `appAutosave.ts` connects the autosaver (`src/io/autosave.ts`) to browser storage
  through the platform adapter. A failure is shown once (DXH-STORE-001 when storage is
  full, DXH-STORE-002 otherwise) with **Save as file**, until autosave works again. The
  copy is removed once the work is saved to a file or the user chooses not to keep it.
- File actions that replace the open document autosave first, then ask.
- `RecoveryDialog.tsx` runs when DXH Studio starts. If autosaved work exists it shows an
  AlertDialog: "DXH Studio closed unexpectedly. Your work from 2 minutes ago was saved." with
  **Restore my work** and **Start fresh** (which removes the copy).
- Only the 5 most recent documents are kept in recovery storage.
