// The fonts DXH Studio can draw with, for the font pickers and the missing-font check.
// `version` goes up whenever a font is added, so the canvas knows to redraw text.
import { create } from 'zustand';

/** Standard weight values (CSS and OpenType agree on them). */
export const FONT_WEIGHTS = {
  thin: 100,
  extraLight: 200,
  light: 300,
  regular: 400,
  medium: 500,
  semiBold: 600,
  bold: 700,
  extraBold: 800,
  black: 900,
} as const;

export type FontSource = 'bundled' | 'uploaded' | 'local';

export interface FontFaceInfo {
  readonly family: string;
  /** 100 (thin) to 900 (black). */
  readonly weight: number;
  readonly italic: boolean;
  readonly source: FontSource;
}

interface FontState {
  faces: readonly FontFaceInfo[];
  version: number;
  addFaces: (faces: readonly FontFaceInfo[]) => void;
  /** A listed face's file was loaded (local fonts load when first used). */
  markLoaded: () => void;
}

const sameFace = (a: FontFaceInfo, b: FontFaceInfo) =>
  a.family === b.family && a.weight === b.weight && a.italic === b.italic;

export const useFontStore = create<FontState>()((set) => ({
  faces: [],
  version: 0,
  addFaces: (faces) => {
    set((state) => {
      const fresh = faces.filter((face) => !state.faces.some((known) => sameFace(known, face)));
      if (fresh.length === 0) return state;
      return { faces: [...state.faces, ...fresh], version: state.version + 1 };
    });
  },
  markLoaded: () => {
    set((state) => ({ version: state.version + 1 }));
  },
}));

/** Family names, sorted, each once. */
export function fontFamilies(faces: readonly FontFaceInfo[]): string[] {
  return [...new Set(faces.map((face) => face.family))].sort((a, b) => a.localeCompare(b));
}

/** Weights available in a family, lightest first. */
export function familyWeights(faces: readonly FontFaceInfo[], family: string): number[] {
  const weights = faces.filter((face) => face.family === family).map((face) => face.weight);
  return [...new Set(weights)].sort((a, b) => a - b);
}
