// What the File menu, shortcuts and start screen do: new, open, open recent, save,
// save as and close. Unsaved work is never dropped without asking first.
import { ToastQueue } from '@adobe/react-spectrum';
import {
  selectDocument,
  selectHasUnsavedChanges,
  useDocumentStore,
} from '../../document/documentStore';
import {
  DXH_PICKER_OPTIONS,
  loadOpenedFile,
  saveCurrentDocument,
  startNewDocument,
} from '../../io/documentFiles';
import { getPlatform } from '../../platform/getPlatform';
import { PlatformError } from '../../platform/platformError';
import type { OpenedTextFile, RecentFile } from '../../platform/platformAdapter';
import { getProblemReporter, showSuccessToast } from '../feedback/problems';
import { messages } from '../messages';
import { forgetAutosavedWork, getAppAutosaver } from '../recovery/appAutosave';
import { useViewStore } from '../shell/viewStore';
import { openProblemDialog, useFileDialogStore } from './fileDialogStore';
import { reportOpenProblem, reportSaveProblem } from './fileProblems';

/** Runs `next` now, or after the user decides what to do with unsaved changes. */
async function afterUnsavedCheck(next: () => Promise<void>): Promise<void> {
  const state = useDocumentStore.getState();
  const isEditing = useViewStore.getState().view === 'editor';
  if (!isEditing || !selectHasUnsavedChanges(state)) return next();
  // Autosave first, so the work is safe whatever the user decides.
  await getAppAutosaver().saveNow();
  const document = selectDocument(state);
  useFileDialogStore.getState().openDialog({
    kind: 'unsaved',
    documentName: document.name,
    proceed: next,
    discard: async () => {
      await forgetAutosavedWork(document.id);
      await next();
    },
  });
}

/**
 * Saves the document, with its saved versions inside when asked. Resolves to true when it
 * was saved (or downloaded).
 */
export async function saveDesign(
  mode: 'save' | 'saveAs' = 'save',
  withVersions = false,
): Promise<boolean> {
  try {
    const outcome = await saveCurrentDocument(mode, withVersions);
    if (outcome.status === 'cancelled') return false;
    await forgetAutosavedWork(selectDocument(useDocumentStore.getState()).id);
    const { saved, downloaded } = messages.files;
    showSuccessToast(
      outcome.status === 'saved' ? saved(outcome.fileName) : downloaded(outcome.fileName),
    );
    return true;
  } catch (error) {
    reportSaveProblem(error, () => void saveDesign(mode, withVersions));
    return false;
  }
}

async function showOpenedFile(opened: OpenedTextFile): Promise<void> {
  const outcome = await loadOpenedFile(opened);
  if (outcome.status === 'problem') {
    const problem = getProblemReporter().report(
      outcome.description.key,
      outcome.problem,
      opened.name,
    );
    openProblemDialog(opened.name, outcome.description, problem.details);
    return;
  }
  useViewStore.getState().showView('editor');
  if (outcome.migratedFrom !== null) ToastQueue.info(messages.files.upgraded(outcome.migratedFrom));
}

export function newDesign(): Promise<void> {
  return afterUnsavedCheck(() => {
    startNewDocument('design');
    useViewStore.getState().showView('editor');
    return Promise.resolve();
  });
}

export function newBoard(): Promise<void> {
  return afterUnsavedCheck(() => {
    startNewDocument('board');
    useViewStore.getState().showView('editor');
    return Promise.resolve();
  });
}

export function openDesign(): Promise<void> {
  return afterUnsavedCheck(async () => {
    try {
      const opened = await getPlatform().files.openTextFile(DXH_PICKER_OPTIONS);
      if (opened) await showOpenedFile(opened);
    } catch (error) {
      reportOpenProblem(error, messages.files.pickerDescription);
    }
  });
}

export function openRecentDesign(recent: RecentFile): Promise<void> {
  return afterUnsavedCheck(async () => {
    try {
      await showOpenedFile(await getPlatform().files.reopenTextFile(recent.location));
    } catch (error) {
      const isMissing = error instanceof PlatformError && error.kind === 'not-found';
      reportOpenProblem(error, recent.name, isMissing ? 'recentFileMissing' : undefined);
    }
  });
}

export function closeDesign(): Promise<void> {
  return afterUnsavedCheck(() => {
    useViewStore.getState().showView('start');
    return Promise.resolve();
  });
}
