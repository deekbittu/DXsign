// The sample records each marked list shows in the HTML prototype and the React export:
// imported records when the design has them (`sampleData`, keyed by list name), otherwise
// records made up on this computer. Also writes sample-data.json, a file to fill in by
// hand or with any assistant, and reads it (or a CSV file) back.
import type { Command } from '../../document/commands/command';
import { editCommand } from '../../document/commands/editCommand';
import type { DxhDocument } from '../../document/documentModel';
import type { SampleData, SampleRecord } from '../../document/nodes/dataTypes';
import type { DataModel, DataSpec } from '../reactExport/dataModel';
import { sampleRecords } from './sampleGenerators';

export const SAMPLE_COUNT = 6;

/** Records for one list: imported ones first, made-up ones when there are none. */
export function recordsFor(document: DxhDocument, spec: DataSpec): readonly SampleRecord[] {
  const imported = document.sampleData?.[spec.label];
  if (imported && imported.length > 0) return imported;
  const fields = spec.fields.map((field) => ({ name: field.key, kind: field.sample }));
  return sampleRecords(fields, SAMPLE_COUNT);
}

export function isImported(document: DxhDocument, spec: DataSpec): boolean {
  return (document.sampleData?.[spec.label]?.length ?? 0) > 0;
}

export function listSpecs(model: DataModel): DataSpec[] {
  return model.specs.filter((spec) => spec.kind === 'list');
}

/** sample-data.json: every list's records, keyed by list name. */
export function sampleDataJson(document: DxhDocument, model: DataModel): string {
  const data = Object.fromEntries(
    listSpecs(model).map((spec) => [spec.label, recordsFor(document, spec)]),
  );
  return `${JSON.stringify(data, null, 2)}\n`;
}

function textRecord(value: unknown): SampleRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Each record must be an object of field names and values.');
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, field]) => [
      key,
      typeof field === 'string' ? field : JSON.stringify(field),
    ]),
  );
}

/** Reads sample-data.json: an object whose values are lists of records. */
export function parseSampleJson(text: string): SampleData {
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Sample data must be an object keyed by list name.');
  }
  return Object.fromEntries(
    Object.entries(parsed).map(([list, records]) => {
      if (!Array.isArray(records)) throw new Error(`"${list}" must be a list of records.`);
      return [list, records.map(textRecord)];
    }),
  );
}

/** Splits CSV text into rows of cells; quoted cells may hold commas, quotes and new lines. */
function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);
    if (quoted) {
      if (character === '"' && text.charAt(index + 1) === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') quoted = false;
      else cell += character;
    } else if (character === '"') quoted = true;
    else if (character === ',') {
      row.push(cell);
      cell = '';
    } else if (character === '\n') {
      rows.push([...row, cell.replace(/\r$/, '')]);
      row = [];
      cell = '';
    } else cell += character;
  }
  if (cell !== '' || row.length > 0) rows.push([...row, cell.replace(/\r$/, '')]);
  return rows.filter((cells) => cells.some((value) => value.trim() !== ''));
}

/** Reads CSV with a header row of field names into records for one list. */
export function parseSampleCsv(text: string): SampleRecord[] {
  const [header, ...rows] = csvRows(text);
  if (!header || header.length === 0) throw new Error('The CSV file has no header row.');
  return rows.map((cells) =>
    Object.fromEntries(header.map((name, column) => [name.trim(), cells[column] ?? ''])),
  );
}

/** Sets the design's imported sample data; null goes back to made-up records. */
export function sampleDataCommand(label: string, data: SampleData | null): Command {
  return editCommand(label, (document) => {
    const { sampleData, ...rest } = document;
    if (data === null || Object.keys(data).length === 0) {
      return sampleData === undefined ? document : rest;
    }
    return { ...rest, sampleData: data };
  });
}
