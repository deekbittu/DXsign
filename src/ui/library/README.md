# library

The Assets panel: this design's own library, shown next to Layers in the left panel.

- `AssetsPanel.tsx` stacks the three groups below.
- `ComponentsList.tsx` lists components from every page (a variant set once) with an
  Insert button that places an instance in the middle of the view.
- `StylesList.tsx` lists fill, text and effect styles to rename or delete.
- `VariablesTable.tsx` shows variables with one value per mode, and adds variables and
  modes. Color changes preview live and become one undo step when dragging pauses.
- `NameField.tsx` and `LibraryGroup.tsx` are small shared pieces.

Styles, variables and instances are kept in step by `document/library` and
`document/components`; this folder only shows them and runs commands.
