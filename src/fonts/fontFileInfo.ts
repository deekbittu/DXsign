// Works out a font's family, weight and style: from the font file itself (uploaded fonts,
// read with opentype.js) or from a style name such as "Semibold Italic" (local fonts).
import { parse } from 'opentype.js';
import { FONT_WEIGHTS, type FontFaceInfo, type FontSource } from './fontStore';

/** fsSelection bit 0 in the font's OS/2 table marks an italic face. */
const ITALIC_FLAG = 1;

/** Weight words used in style names, checked longest first so "semibold" isn't "bold". */
const W = FONT_WEIGHTS;
const WEIGHT_WORDS: readonly (readonly [string, number])[] = Object.entries({
  extralight: W.extraLight,
  ultralight: W.extraLight,
  extrabold: W.extraBold,
  ultrabold: W.extraBold,
  semibold: W.semiBold,
  demibold: W.semiBold,
  hairline: W.thin,
  regular: W.regular,
  medium: W.medium,
  normal: W.regular,
  black: W.black,
  heavy: W.black,
  light: W.light,
  thin: W.thin,
  bold: W.bold,
  book: W.regular,
});

/** Weight and italic from a style name such as "Bold Italic". */
export function parseStyleName(style: string): { weight: number; italic: boolean } {
  const compact = style.toLowerCase().replace(/[\s_-]/g, '');
  const match = WEIGHT_WORDS.find(([word]) => compact.includes(word));
  return { weight: match ? match[1] : W.regular, italic: /italic|oblique/.test(compact) };
}

/** Reads a font file's names and style. Null when the file isn't a font opentype.js reads. */
export function readFontFileInfo(data: ArrayBuffer, source: FontSource): FontFaceInfo | null {
  try {
    const font = parse(data);
    const { names } = font;
    const family = (names.typoFamilyName ?? names.preferredFamily ?? names.fontFamily)?.en;
    if (!family) return null;
    const subfamily = (names.typoSubfamilyName ?? names.preferredSubfamily ?? names.fontSubfamily)
      ?.en;
    const fromName = parseStyleName(subfamily ?? '');
    const os2 = font.tables.os2;
    const italic = fromName.italic || ((os2?.fsSelection ?? 0) & ITALIC_FLAG) !== 0;
    return { family, weight: os2?.usWeightClass ?? fromName.weight, italic, source };
  } catch {
    return null;
  }
}
