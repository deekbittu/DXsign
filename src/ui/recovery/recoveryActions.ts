// Restoring or discarding autosaved work found when DXH Studio starts.
import { ToastQueue } from '@adobe/react-spectrum';
import { useDocumentStore } from '../../document/documentStore';
import { useCurrentFileStore } from '../../io/currentFileStore';
import { readDxhInWorker } from '../../io/readDxhInWorker';
import { getPlatform } from '../../platform/getPlatform';
import type { RecoverySnapshot } from '../../platform/platformAdapter';
import { formatProblemToast, getProblemReporter } from '../feedback/problems';
import { messages } from '../messages';
import { useViewStore } from '../shell/viewStore';

export async function findRecoverableWork(): Promise<RecoverySnapshot | null> {
  try {
    return await getPlatform().recovery.latest();
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Crash recovery');
    return null;
  }
}

async function reportUnreadable(snapshot: RecoverySnapshot, error: unknown): Promise<void> {
  const problem = getProblemReporter().report(
    'recoveryUnreadable',
    { error, text: snapshot.text },
    snapshot.documentName,
  );
  ToastQueue.negative(formatProblemToast(problem));
  try {
    await getPlatform().recovery.remove(snapshot.documentId);
  } catch (removeError) {
    getProblemReporter().report('unexpected', removeError, 'Crash recovery');
  }
}

export async function restoreWork(snapshot: RecoverySnapshot): Promise<void> {
  try {
    const result = await readDxhInWorker(snapshot.text);
    if (!result.ok) {
      await reportUnreadable(snapshot, result.problem);
      return;
    }
    useDocumentStore.getState().loadDocument(result.document, { isSaved: false });
    useCurrentFileStore.getState().setLocation(snapshot.location);
    useViewStore.getState().showView('editor');
    ToastQueue.info(messages.recovery.restored);
  } catch (error) {
    await reportUnreadable(snapshot, error);
  }
}

export async function discardRecoveredWork(): Promise<void> {
  try {
    await getPlatform().recovery.clear();
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Crash recovery');
  }
}
