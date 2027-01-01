# ui/files

Everything the user does with files.

- `StartScreen.tsx` is shown when DXH Studio opens: **Create new design**, **Open .dxh file**,
  and the recent files list (`RecentFilesList.tsx`, loaded by `useRecentFiles.ts`). With no
  recent files it shows the empty state "You have no recent files."
- `FileMenu.tsx` is the File menu in the top bar: New design, Open…, Save, Save as…,
  Save with versions, Import, Export as React project…, Close design.
  `ExportProjectDialog.tsx` is the Export as React project dialog and its open state;
  `PrototypeDialog.tsx` the Export HTML prototype dialog, with `SampleDataFields.tsx`
  for its sample data. `FrameChoiceFields.tsx` is their shared frame choice. `useFileShortcuts.ts` adds Ctrl/Cmd+O, Ctrl/Cmd+S and Shift+Ctrl/Cmd+S
  (listening in the capture phase, because text fields stop key events from bubbling).
  New design has no shortcut because browsers reserve Ctrl/Cmd+N.
- `fileCommands.ts` runs each action. Before replacing or closing a document with unsaved
  changes it asks first (`UnsavedChangesDialog.tsx`: Save and continue, Continue without
  saving, Keep editing).
- `fileProblems.ts` reports problems: a failed save shows an error toast with
  **Retry save**; a file that can't be opened shows `OpenProblemDialog.tsx` with the line
  to fix and **Choose another file**.

The file reading and writing itself lives in `src/io/documentFiles.ts`; reading runs in a
Web Worker so large files don't freeze the window.
