// Compare with a .dxh file: asks for a file, reads it (upgrading older formats) and offers
// it as the "before" side of the Compare view. A file that can't be read is reported.
import { DXH_PICKER_OPTIONS } from '../../io/documentFiles';
import { readDxhInWorker } from '../../io/readDxhInWorker';
import { FILE_SOURCE, updateCompare } from '../../inspect/versions/compareStore';
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter, showProblemToast } from '../feedback/problems';

export async function openCompareFile(): Promise<void> {
  try {
    const opened = await getPlatform().files.openTextFile(DXH_PICKER_OPTIONS);
    if (!opened) return;
    const result = await readDxhInWorker(opened.text);
    if (!result.ok) throw new Error(`${opened.name} is not a readable .dxh file`);
    updateCompare({
      otherFile: { name: opened.name, document: result.document },
      before: FILE_SOURCE,
    });
  } catch (error) {
    showProblemToast(getProblemReporter().report('compareFileUnreadable', error, 'Compare'));
  }
}
