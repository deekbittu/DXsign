// Turns a failed file operation into the right message: a toast for saves (with Retry
// save) and a dialog for opens (with Choose another file). Every problem is logged.
import { ToastQueue } from '@adobe/react-spectrum';
import { PlatformError } from '../../platform/platformError';
import { getProblemReporter, formatProblemToast } from '../feedback/problems';
import { messages, type ProblemKey } from '../messages';
import { useFileDialogStore } from './fileDialogStore';

function problemKeyFor(error: unknown, fallback: ProblemKey): ProblemKey {
  if (!(error instanceof PlatformError)) return 'unexpected';
  if (error.kind === 'permission-denied') return 'filePermission';
  return fallback;
}

export function reportSaveProblem(error: unknown, retry: () => void): void {
  const problem = getProblemReporter().report(
    problemKeyFor(error, 'fileSaveFailed'),
    error,
    'Save',
  );
  ToastQueue.negative(formatProblemToast(problem), {
    actionLabel: messages.files.retrySave,
    onAction: retry,
    shouldCloseOnAction: true,
  });
}

export function reportOpenProblem(error: unknown, fileName: string, key?: ProblemKey): void {
  const problemKey = key ?? problemKeyFor(error, 'fileUnreadable');
  const problem = getProblemReporter().report(problemKey, error, fileName);
  useFileDialogStore.getState().openDialog({
    kind: 'openProblem',
    fileName,
    key: problemKey,
    where: '',
    details: problem.details,
  });
}
