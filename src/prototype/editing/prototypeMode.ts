// Whether the editor is in Design or Prototype mode, and the link being dragged from a
// layer to a frame. This is editor state, not part of the document: switching modes is
// not an undo step.
import { useMemo } from 'react';
import { create } from 'zustand';
import type { Point } from '../../document/geometry/matrix';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../../editor/editorStore';

export type EditorMode = 'design' | 'prototype';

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
  toggleMode: () => void;
  setLinkDrag: (linkDrag: LinkDrag | null) => void;
}

export const usePrototypeModeStore = create<PrototypeModeState>()((set) => ({
  mode: 'design',
  linkDrag: null,
  setMode: (mode) => {
    set({ mode, linkDrag: null });
  },
  toggleMode: () => {
    set((state) => ({ mode: state.mode === 'design' ? 'prototype' : 'design', linkDrag: null }));
  },
  setLinkDrag: (linkDrag) => {
    set({ linkDrag });
  },
}));

/** Switches mode; Prototype mode always starts with the move tool, which makes links. */
export function toggleEditorMode(): void {
  usePrototypeModeStore.getState().toggleMode();
  if (isPrototypeMode()) useEditorStore.getState().setTool('move');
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
