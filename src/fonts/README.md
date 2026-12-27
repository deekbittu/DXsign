# fonts

Which fonts DXH Studio can draw text with, and how fonts are added.

- `fontStore.ts` lists every known face (family, weight, italic, where it came from) for
  the font pickers and the missing-font check. `version` goes up when a font is added
  or loaded, and the canvas then lays out and redraws text.
- `bundledFonts.ts` loads IBM Plex Sans and IBM Plex Mono (SIL Open Font License) into the
  canvas at start-up, so text works offline in every browser.
- `addFonts.ts` adds fonts beyond the bundled ones:
  - uploaded TTF, OTF and WOFF files are read with opentype.js (`fontFileInfo.ts`) and kept
    in the browser's private storage (the platform adapter's `fonts.saved`), so they load
    again on the next visit;
  - fonts installed on the computer are listed through the Local Font Access API (Chrome
    and Edge, after the user allows it). A family's files are read only when a layer first
    uses it, because a computer can have hundreds of fonts.
- `useFonts.ts` runs the start-up steps and loads local families the open design uses.
- `missingFonts.ts` finds families a design uses that aren't available and replaces them
  in one undo step; `ui/dialogs/MissingFontsDialog.tsx` offers this after opening a file.
