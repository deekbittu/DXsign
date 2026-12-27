// The small part of opentype.js (MIT) that DXH Studio uses: reading a font file's names,
// weight and style, and glyph outlines for export. The library ships without type definitions.
declare module 'opentype.js' {
  interface LocalizedName {
    readonly en?: string;
    readonly [language: string]: string | undefined;
  }

  interface FontNames {
    readonly fontFamily?: LocalizedName;
    readonly fontSubfamily?: LocalizedName;
    readonly typoFamilyName?: LocalizedName;
    readonly typoSubfamilyName?: LocalizedName;
    readonly preferredFamily?: LocalizedName;
    readonly preferredSubfamily?: LocalizedName;
  }

  interface Os2Table {
    readonly usWeightClass?: number;
    readonly fsSelection?: number;
  }

  export interface Path {
    toPathData(decimalPlaces?: number): string;
  }

  export interface Glyph {
    getPath(x: number, y: number, fontSize: number): Path;
  }

  export interface Font {
    readonly names: FontNames;
    readonly tables: { readonly os2?: Os2Table };
    readonly glyphs: { get(index: number): Glyph };
  }

  export function parse(buffer: ArrayBuffer): Font;
}
