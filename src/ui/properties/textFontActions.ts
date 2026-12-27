// Adding fonts from the Text section: a font file from disk, or the fonts installed on the
// computer (Chrome and Edge). Results and problems are shown as toasts.
import { listLocalFonts, uploadFontFiles } from '../../fonts/addFonts';
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter, showProblemToast, showSuccessToast } from '../feedback/problems';
import { messages } from '../messages';

const FONT_PICKER = {
  description: messages.textProperties.fontFileDescription,
  extensions: ['.ttf', '.otf', '.woff'],
  mimeType: 'font/ttf',
} as const;

export async function addFontFile(): Promise<void> {
  const file = await getPlatform().files.openBinaryFile(FONT_PICKER);
  if (!file) return;
  const rejected = await uploadFontFiles([file]);
  if (rejected.length > 0) {
    showProblemToast(getProblemReporter().report('fontFileRejected', rejected.join(', '), 'Fonts'));
    return;
  }
  showSuccessToast(messages.textProperties.fontsAdded(1));
}

export async function addLocalFonts(): Promise<void> {
  try {
    const count = await listLocalFonts();
    showSuccessToast(messages.textProperties.localFontsListed(count));
  } catch (error) {
    showProblemToast(getProblemReporter().report('localFontsUnavailable', error, 'Fonts'));
  }
}
