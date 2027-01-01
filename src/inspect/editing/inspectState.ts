// Inspect mode's own editor state: whether Alt is held, which measures from the selected
// layer to its parent instead of to the hovered layer, and the color format the panel
// uses. Not part of the document.
import { useMemo } from 'react';
import { create } from 'zustand';
import { usePrototypeModeStore } from '../../prototype/editing/prototypeMode';
import type { ColorFormat } from '../values/colorFormats';

interface InspectState {
  measureToParent: boolean;
  setMeasureToParent: (measureToParent: boolean) => void;
  colorFormat: ColorFormat;
  setColorFormat: (colorFormat: ColorFormat) => void;
}

export const useInspectStore = create<InspectState>()((set) => ({
  measureToParent: false,
  setMeasureToParent: (measureToParent) => {
    set({ measureToParent });
  },
  colorFormat: 'hex',
  setColorFormat: (colorFormat) => {
    set({ colorFormat });
  },
}));

export interface InspectOverlay {
  readonly measureToParent: boolean;
}

/** What the canvas draws for Inspect mode; null in the other modes. */
export function useInspectOverlay(): InspectOverlay | null {
  const isInspect = usePrototypeModeStore((state) => state.mode === 'inspect');
  const measureToParent = useInspectStore((state) => state.measureToParent);
  return useMemo(() => (isInspect ? { measureToParent } : null), [isInspect, measureToParent]);
}
