// Inspect mode's own editor state: whether Alt is held, which measures from the selected
// layer to its parent instead of to the hovered layer, and the color format, code
// language and units the panel uses. Not part of the document.
import { useMemo } from 'react';
import { create } from 'zustand';
import { usePrototypeModeStore } from '../../prototype/editing/prototypeMode';
import type { ColorFormat } from '../values/colorFormats';
import type { CodeLanguage } from '../code/codeShared';
import type { WebUnit } from '../code/units';

interface InspectState {
  measureToParent: boolean;
  setMeasureToParent: (measureToParent: boolean) => void;
  colorFormat: ColorFormat;
  setColorFormat: (colorFormat: ColorFormat) => void;
  codeLanguage: CodeLanguage;
  setCodeLanguage: (codeLanguage: CodeLanguage) => void;
  webUnit: WebUnit;
  setWebUnit: (webUnit: WebUnit) => void;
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
  codeLanguage: 'css',
  setCodeLanguage: (codeLanguage) => {
    set({ codeLanguage });
  },
  webUnit: 'px',
  setWebUnit: (webUnit) => {
    set({ webUnit });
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
