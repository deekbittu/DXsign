// Exports the chosen frames as a React project: builds its files, zips them into one
// folder and saves the zip where the person picks (File System Access API, or a download).
import { zipSync, type Zippable } from 'fflate';
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { exportSvg } from '../../io/export/svgExport';
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter, showProblemToast, showSuccessToast } from '../../ui/feedback/problems';
import { messages } from '../../ui/messages';
import { readyFrameIds } from '../readyForDev/readyCommands';
import { className } from './names';
import { buildProjectFiles, type ProjectFiles } from './projectFiles';

const ZIP_TYPE = 'application/zip';
const text = messages.reactExport;

export type FrameChoice = 'all' | 'ready';

/** The frames each choice exports, in page order. */
export function framesToExport(document: DxhDocument, pageId: string, choice: FrameChoice) {
  if (choice === 'ready') return readyFrameIds(document, pageId);
  const page = document.pages.find((candidate) => candidate.id === pageId);
  return (page?.childIds ?? []).filter((id) => document.nodes[id]?.type === 'frame');
}

/** Zips the files inside one folder named after the project. */
export function zipProject(files: ProjectFiles, folder: string): Uint8Array {
  const encoder = new TextEncoder();
  const entries: Zippable = {};
  for (const [path, content] of Object.entries(files)) {
    entries[`${folder}/${path}`] = typeof content === 'string' ? encoder.encode(content) : content;
  }
  return zipSync(entries);
}

/** Exports the frames as a project zip. Returns true when it was saved. */
export async function exportReactProject(
  document: DxhDocument,
  frameIds: readonly NodeId[],
): Promise<boolean> {
  try {
    const svgOf = (id: NodeId) => exportSvg(document, id, { outlineText: false });
    const files = await buildProjectFiles(document, frameIds, document.name, svgOf);
    const zip = zipProject(files, className(document.name, 'dxh-project'));
    const location = await getPlatform().files.saveBinaryFileAs(
      new Blob([zip.slice()], { type: ZIP_TYPE }),
      {
        suggestedName: text.zipName(document.name),
        description: text.zipDescription,
        extensions: ['.zip'],
        mimeType: ZIP_TYPE,
      },
    );
    if (!location) return false;
    showSuccessToast(text.exported(frameIds.length));
    return true;
  } catch (error) {
    showProblemToast(getProblemReporter().report('projectNotExported', error, 'React export'));
    return false;
  }
}
