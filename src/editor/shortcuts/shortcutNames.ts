// IDs and groups of the editor shortcuts. Their names for people are in messages.shortcuts.
export const SHORTCUT_GROUPS = ['tools', 'edit', 'arrange', 'view'] as const;

/** "hidden" shortcuts work but are not listed separately in the dialog. */
export type ShortcutGroup = (typeof SHORTCUT_GROUPS)[number] | 'hidden';

export type ShortcutId =
  | 'move'
  | 'hand'
  | 'frame'
  | 'rectangle'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'undo'
  | 'redo'
  | 'copy'
  | 'cut'
  | 'paste'
  | 'duplicate'
  | 'delete'
  | 'selectAll'
  | 'deselect'
  | 'group'
  | 'ungroup'
  | 'bringForward'
  | 'sendBackward'
  | 'bringToFront'
  | 'sendToBack'
  | 'hideShow'
  | 'lock'
  | 'nudge'
  | 'nudgeLarge'
  | 'zoomIn'
  | 'zoomOut'
  | 'zoom100'
  | 'zoomFit'
  | 'zoomSelection'
  | 'rulers'
  | 'layoutGrids'
  | 'pixelGrid'
  | 'shortcuts';
