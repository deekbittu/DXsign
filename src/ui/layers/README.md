# layers

The left panel's pages list and layer tree.

- `PagesSection.tsx` lists pages (Spectrum ListView): click to switch, the + button adds
  a page, and each page's menu renames or deletes it. The last page can't be deleted.
- `LayerTree.tsx` shows the current page's layers with React Aria's Tree inside a
  Virtualizer, so only visible rows exist in the page even with 10,000 layers. Its
  selection is the editor's selection. Dragging rows (React Aria drag and drop) runs one
  move command; `layerTreeModel.ts` turns the drop into a place in the document's
  back-to-front order.
- `LayerRowContent.tsx` is one row: arrow, type icon, name (double-click or Enter to
  rename) and the hide and lock buttons, which show on hover or while they are on.
- Styles are in `layerTree.css`, using Spectrum's theme variables.
- `ReadyFilter.tsx` is the Show only ready for dev switch, shown while the page has
  frames marked ready for dev. Marked frames also get a check in their row.
