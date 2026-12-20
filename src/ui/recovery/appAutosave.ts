// The app's autosaver, connected to platform storage and to the user-facing messages.
// A failure is shown once (not every 30 seconds) until autosave works again.
import { ToastQueue } from '@adobe/react-spectrum';
import { createAutosaver, type Autosaver } from '../../io/autosave';
import type { RecoveryStore } from '../../platform/platformAdapter';
import { getPlatform } from '../../platform/getPlatform';
import { PlatformError } from '../../platform/platformError';
import { formatProblemToast, getProblemReporter } from '../feedback/problems';
import { saveDesign } from '../files/fileCommands';
import { messages } from '../messages';
import { useAutosaveStatusStore } from './autosaveStatusStore';

let appAutosaver: Autosaver | null = null;

function showAutosaveProblem(error: unknown): void {
  const isFull = error instanceof PlatformError && error.kind === 'storage-full';
  const problem = getProblemReporter().report(
    isFull ? 'storageFull' : 'autosaveFailed',
    error,
    'Autosave',
  );
  ToastQueue.negative(formatProblemToast(problem), {
    actionLabel: messages.files.saveAsFile,
    onAction: () => void saveDesign('saveAs'),
    shouldCloseOnAction: true,
  });
}

/** An autosaver that shows a failure once, not every 30 seconds, until it works again. */
export function createAppAutosaver(recovery: RecoveryStore): Autosaver {
  let isFailureShown = false;
  return createAutosaver(recovery, {
    onSaved: (savedAt) => {
      isFailureShown = false;
      useAutosaveStatusStore.getState().setLastAutosavedAt(savedAt);
    },
    onError: (error) => {
      if (isFailureShown) return;
      isFailureShown = true;
      showAutosaveProblem(error);
    },
  });
}

export function getAppAutosaver(): Autosaver {
  appAutosaver ??= createAppAutosaver(getPlatform().recovery);
  return appAutosaver;
}

/** Removes the autosaved copy once the work is safely in a file or deliberately dropped. */
export async function forgetAutosavedWork(documentId: string): Promise<void> {
  try {
    await getPlatform().recovery.remove(documentId);
    useAutosaveStatusStore.getState().setLastAutosavedAt(null);
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Autosave');
  }
}
