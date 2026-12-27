# document

The DXH Studio document and the only way to change it.

- `documentModel.ts` defines the document: plain JSON-safe data that is written to a
  `.dxh` file as it is. Pages list their top-level layers; all layers live in one flat
  `nodes` map keyed by a stable ID, which keeps edits small and makes real-time sync
  (Yjs) possible later.
- `createId.ts` makes readable IDs such as `page_V1StGXR8Z5jdHi6B`.
- `commands/` holds Commands. Each has `do` and `undo` and returns a new document instead
  of changing the old one, so undo is exact and the renderer can spot what changed by
  comparing objects.
- `commandHistory.ts` keeps undo and redo stacks (500 steps; the oldest drops first) and a
  revision number used to detect unsaved changes.
- `documentStore.ts` is the Zustand store the UI uses: `execute`, `undo`, `redo`, and
  `loadDocument` for new or opened files.

- `commands/editCommand.ts` makes a command from a plain edit function and remembers only
  what changed, for edits that touch many places (group, move between parents, paste,
  pages). `nodes/groupFit.ts` keeps groups fitted to their children.
- `layout/` holds align, distribute, constraints and Auto Layout. Every edit command runs
  `layout/settleLayout.ts`, so frames keep their children laid out (see its README).
- `library/` holds styles and variables (types, commands, and the sync that copies their
  values into layers). `components/` holds components, instances and variants.
  `settleDocument.ts` runs library sync, instance sync and layout after every edit.
