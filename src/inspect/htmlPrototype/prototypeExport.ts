// What the HTML prototype dialog's buttons do: export the prototype file, save
// sample-data.json (to fill in by hand or with an assistant), import sample data from
// JSON or CSV (an undoable change to the design), and go back to made-up data.
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { runCommand } from '../../editor/tools/editorContext';
import { exportSvg } from '../../io/export/svgExport';
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter, showProblemToast, showSuccessToast } from '../../ui/feedback/problems';
import { messages } from '../../ui/messages';
import { collectDataModel } from '../reactExport/dataModel';
import {
  parseSampleCsv,
  parseSampleJson,
  sampleDataCommand,
  sampleDataJson,
} from '../sampleData/sampleDataSets';
import { buildPrototypeHtml } from './prototypeFile';

const text = messages.htmlPrototype;
const HTML_TYPE = 'text/html';
const JSON_TYPE = 'application/json';

/** Saves the prototype as one HTML file. Returns true when it was saved. */
export async function exportHtmlPrototype(document: DxhDocument, frameIds: readonly NodeId[]) {
  try {
    const svgOf = (id: NodeId) => exportSvg(document, id, { outlineText: false });
    const html = await buildPrototypeHtml(document, frameIds, svgOf);
    const location = await getPlatform().files.saveTextFileAs(html, {
      suggestedName: text.fileName(document.name),
      description: text.fileDescription,
      extensions: ['.html'],
      mimeType: HTML_TYPE,
    });
    if (!location) return false;
    showSuccessToast(text.exported(frameIds.length));
    return true;
  } catch (error) {
    showProblemToast(getProblemReporter().report('prototypeNotExported', error, 'HTML prototype'));
    return false;
  }
}

/** Saves sample-data.json with every list's current records. */
export async function saveSampleDataJson(document: DxhDocument, frameIds: readonly NodeId[]) {
  const json = sampleDataJson(document, collectDataModel(document, frameIds));
  const location = await getPlatform().files.saveTextFileAs(json, {
    suggestedName: text.sampleFileName,
    description: text.sampleFileDescription,
    extensions: ['.json'],
    mimeType: JSON_TYPE,
  });
  if (location) showSuccessToast(text.sampleSaved);
}

/**
 * Imports sample data. A JSON file replaces the records of every list it names; a CSV file
 * (header row of field names) replaces the records of `csvList`.
 */
export async function importSampleData(document: DxhDocument, csvList: string | null) {
  const file = await getPlatform().files.openTextFile({
    description: text.importDescription,
    extensions: ['.json', '.csv'],
    mimeType: 'text/plain',
  });
  if (!file) return;
  try {
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    if (isCsv && !csvList) throw new Error('No list to put the CSV records in.');
    const imported =
      isCsv && csvList ? { [csvList]: parseSampleCsv(file.text) } : parseSampleJson(file.text);
    runCommand(
      sampleDataCommand(messages.commands.importSampleData, {
        ...document.sampleData,
        ...imported,
      }),
    );
    showSuccessToast(text.imported(Object.keys(imported).length));
  } catch (error) {
    showProblemToast(getProblemReporter().report('sampleDataUnreadable', error, file.name));
  }
}

export function restoreMadeUpData(): void {
  runCommand(sampleDataCommand(messages.commands.clearSampleData, null));
  showSuccessToast(text.madeUpRestored);
}
