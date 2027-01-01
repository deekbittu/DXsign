// Whether the editor is in Design, Prototype or Inspect mode, and the link being dragged
// from a layer to a frame. This is editor state, not part of the document: switching modes
// is not an undo step.
import { useMemo } from 'react';
import { create } from 'zustand';
import type { Point } from '../../document/geometry/matrix';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../../editor/editorStore';

export type EditorMode = 'design' | 'prototype' | 'inspect';

export interface LinkDrag {
  readonly fromId: NodeId;
  /** The pointer, in page coordinates. */
  readonly pointer: Point;
  /** The frame the link would go to if released now. */
  readonly targetId: NodeId | null;
}

interface PrototypeModeState {
  mode: EditorMode;
  linkDrag: LinkDrag | null;
  setMode: (mode: EditorMode) => void;
  /** Switches to the given mode, or back to Design when already in it. */
  toggleMode: (mode: Exclude<EditorMode, 'design'>) => void;
  setLinkDrag: (linkDrag: LinkDrag | null) => void;
}

export const usePrototypeModeStore = create<PrototypeModeState>()((set) => ({
  mode: 'design',
  linkDrag: null,
  setMode: (mode) => {
    set({ mode, linkDrag: null });
  },
  toggleMode: (mode) => {
    set((state) => ({ mode: state.mode === mode ? 'design' : mode, linkDrag: null }));
  },
  setLinkDrag: (linkDrag) => {
    set({ linkDrag });
  },
}));

/**
 * Switches to a mode. Prototype and Inspect always start with the move tool: it makes
 * links in Prototype mode and picks layers to measure in Inspect mode.
 */
export function setEditorMode(mode: EditorMode): void {
  usePrototypeModeStore.getState().setMode(mode);
  if (mode !== 'design') useEditorStore.getState().setTool('move');
}

/** Shift+E: Prototype mode on and off. */
export function toggleEditorMode(): void {
  usePrototypeModeStore.getState().toggleMode('prototype');
  if (isPrototypeMode()) useEditorStore.getState().setTool('move');
}

/** Shift+I: Inspect mode on and off. */
export function toggleInspectMode(): void {
  usePrototypeModeStore.getState().toggleMode('inspect');
  if (isInspectMode()) useEditorStore.getState().setTool('move');
}

export function isInspectMode(): boolean {
  return usePrototypeModeStore.getState().mode === 'inspect';
}

export function isPrototypeMode(): boolean {
  return usePrototypeModeStore.getState().mode === 'prototype';
}

/** What the canvas draws for Prototype mode; null in Design mode. */
export function usePrototypeOverlay(): { readonly linkDrag: LinkDrag | null } | null {
  const mode = usePrototypeModeStore((state) => state.mode);
  const linkDrag = usePrototypeModeStore((state) => state.linkDrag);
  return useMemo(() => (mode === 'prototype' ? { linkDrag } : null), [mode, linkDrag]);
}
