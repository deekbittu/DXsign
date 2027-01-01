// Which editor shortcuts still work in Inspect mode: the ones that leave the document
// alone (picking, copying, zooming, views and switching modes), plus undo and redo, so a
// Ready for dev mark can be taken back. Drawing tools and every change to layers are off,
// so nothing can be edited by accident while measuring.
import type { ShortcutId } from '../../editor/shortcuts/shortcutNames';

const INSPECT_SHORTCUTS: ReadonlySet<ShortcutId> = new Set<ShortcutId>([
  'move',
  'hand',
  'copy',
  'copyAsSvg',
  'selectAll',
  'deselect',
  'undo',
  'redo',
  'zoomIn',
  'zoomOut',
  'zoom100',
  'zoomFit',
  'zoomSelection',
  'rulers',
  'layoutGrids',
  'pixelGrid',
  'shortcuts',
  'prototypeMode',
  'inspectMode',
]);

export function worksInInspect(id: ShortcutId): boolean {
  return INSPECT_SHORTCUTS.has(id);
}
