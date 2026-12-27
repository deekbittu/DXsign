// The fonts that ship with DXH Studio (IBM Plex, SIL Open Font License), loaded into the
// canvas at start-up so text works offline and on every browser.
import monoMediumUrl from '../ui/theme/fonts/IBMPlexMono-Medium.woff2?url';
import monoRegularUrl from '../ui/theme/fonts/IBMPlexMono-Regular.woff2?url';
import sansBoldUrl from '../ui/theme/fonts/IBMPlexSans-Bold.woff2?url';
import sansItalicUrl from '../ui/theme/fonts/IBMPlexSans-Italic.woff2?url';
import sansMediumUrl from '../ui/theme/fonts/IBMPlexSans-Medium.woff2?url';
import sansRegularUrl from '../ui/theme/fonts/IBMPlexSans-Regular.woff2?url';
import sansSemiBoldUrl from '../ui/theme/fonts/IBMPlexSans-SemiBold.woff2?url';
import { addFontData, announceFaces } from '../render/text/fontLibrary';
import type { FontFaceInfo } from './fontStore';

const SANS = 'IBM Plex Sans';
const MONO = 'IBM Plex Mono';

const BUNDLED: readonly (FontFaceInfo & { readonly url: string })[] = [
  { family: SANS, weight: 400, italic: false, source: 'bundled', url: sansRegularUrl },
  { family: SANS, weight: 400, italic: true, source: 'bundled', url: sansItalicUrl },
  { family: SANS, weight: 500, italic: false, source: 'bundled', url: sansMediumUrl },
  { family: SANS, weight: 600, italic: false, source: 'bundled', url: sansSemiBoldUrl },
  { family: SANS, weight: 700, italic: false, source: 'bundled', url: sansBoldUrl },
  { family: MONO, weight: 400, italic: false, source: 'bundled', url: monoRegularUrl },
  { family: MONO, weight: 500, italic: false, source: 'bundled', url: monoMediumUrl },
];

async function loadOne({ url, ...info }: (typeof BUNDLED)[number]): Promise<FontFaceInfo | null> {
  const response = await fetch(url);
  if (!response.ok) return null;
  return addFontData(await response.arrayBuffer(), info) ? info : null;
}

/** Loads the bundled fonts; the font library must be started first. */
export async function loadBundledFonts(): Promise<void> {
  const loaded = await Promise.all(BUNDLED.map(loadOne));
  announceFaces(loaded.filter((face) => face !== null));
}
