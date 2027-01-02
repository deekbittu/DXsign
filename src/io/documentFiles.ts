// Opening and saving the current document as .dxh files through the platform adapter.
// Platform problems are thrown as PlatformError; file content problems are returned with
// their plain-language description so the UI can show where the file is broken.
import { selectDocument, useDocumentStore } from '../document/documentStore';
import { createDocument } from '../document/createDocument';
import type { DocumentType } from '../document/documentModel';
import { getPlatform } from '../platform/getPlatform';
import type { FilePickerOptions, FileLocation, OpenedTextFile } from '../platform/platformAdapter';
import { getProblemReporter } from '../ui/feedback/problems';
import { messages } from '../ui/messages';
import { useCurrentFileStore } from './currentFileStore';
import { describeReadProblem, type ReadProblemDescription } from './describeReadProblem';
import type { DxhReadProblem } from './readDxh';
import { readDxhInWorker } from './readDxhInWorker';
import { fileVersionsOf, importFileVersions } from './fileVersions';
import type { DxhFileVersion } from './readDxh';
import { DXH_FILE_EXTENSION, DXH_MIME_TYPE, suggestFileName, writeDxh } from './writeDxh';

export const DXH_PICKER_OPTIONS: FilePickerOptions = {
  description: messages.files.pickerDescription,
  extensions: [DXH_FILE_EXTENSION],
  mimeType: DXH_MIME_TYPE,
};

export type OpenOutcome =
  | { readonly status: 'opened'; readonly migratedFrom: number | null }
  | {
      readonly status: 'problem';
      readonly fileName: string;
      readonly description: ReadProblemDescription;
      readonly problem: DxhReadProblem;
    };

export type SaveOutcome =
  | { readonly status: 'saved' | 'downloaded'; readonly fileName: string }
  | { readonly status: 'cancelled' };

function nowIso(): string {
  return new Date().toISOString();
}

/** A file that opened or saved fine should not fail because the recent list couldn't update. */
async function rememberRecent(location: FileLocation): Promise<void> {
  try {
    await getPlatform().recentFiles.remember(location, nowIso());
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Recent files');
  }
}

/** A file that opened fine should not fail because its versions couldn't be kept. */
async function keepFileVersions(documentId: string, versions: readonly DxhFileVersion[]) {
  try {
    await importFileVersions(documentId, versions);
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Saved versions');
  }
}

export function startNewDocument(type: DocumentType = 'design'): void {
  const name =
    type === 'board' ? messages.document.untitledBoardName : messages.document.untitledName;
  useDocumentStore.getState().loadDocument(createDocument(name, type));
  useCurrentFileStore.getState().setLocation(null);
}

export async function loadOpenedFile(opened: OpenedTextFile): Promise<OpenOutcome> {
  const result = await readDxhInWorker(opened.text);
  if (!result.ok) {
    return {
      status: 'problem',
      fileName: opened.name,
      description: describeReadProblem(result.problem),
      problem: result.problem,
    };
  }
  useDocumentStore.getState().loadDocument(result.document);
  useCurrentFileStore.getState().setLocation(opened.location);
  if (result.versions.length > 0) await keepFileVersions(result.document.id, result.versions);
  if (opened.location) await rememberRecent(opened.location);
  return { status: 'opened', migratedFrom: result.migratedFrom };
}

function finishSave(location: FileLocation, revision: number): SaveOutcome {
  useDocumentStore.getState().markSaved(revision);
  useCurrentFileStore.getState().setLocation(location);
  return { status: location.kind === 'download' ? 'downloaded' : 'saved', fileName: location.name };
}

/** Saves the document; with versions, its saved versions go into the file too. */
export async function saveCurrentDocument(
  mode: 'save' | 'saveAs',
  withVersions = false,
): Promise<SaveOutcome> {
  const { files } = getPlatform();
  const state = useDocumentStore.getState();
  const document = selectDocument(state);
  const text = writeDxh(document, withVersions ? await fileVersionsOf(document.id) : []);
  const existing = useCurrentFileStore.getState().location;
  if (mode === 'save' && existing && files.canSaveInPlace) {
    await files.saveTextFile(existing, text);
    await rememberRecent(existing);
    return finishSave(existing, state.history.revision);
  }
  const options = { ...DXH_PICKER_OPTIONS, suggestedName: suggestFileName(document.name) };
  const location = await files.saveTextFileAs(text, options);
  if (!location) return { status: 'cancelled' };
  await rememberRecent(location);
  return finishSave(location, state.history.revision);
}
