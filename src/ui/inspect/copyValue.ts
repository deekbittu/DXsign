// Copies one Inspect value to the clipboard and says so in a toast. If the browser
// refuses, the problem is reported with its own code (DXH-INSPECT-001).
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter, showProblemToast, showSuccessToast } from '../feedback/problems';
import { messages } from '../messages';

export async function copyValue(label: string, value: string, done?: string): Promise<void> {
  try {
    await getPlatform().clipboard.writeText(value);
    showSuccessToast(done ?? messages.inspect.copied(label));
  } catch (error) {
    showProblemToast(getProblemReporter().report('valueNotCopied', error, 'Inspect panel'));
  }
}
