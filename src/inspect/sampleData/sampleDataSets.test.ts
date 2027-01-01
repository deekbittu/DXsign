// Checks where list records come from (imported or made up), sample-data.json, reading
// JSON and CSV, and the undoable sample data command.
import { describe, expect, it } from 'vitest';
import { collectDataModel } from '../reactExport/dataModel';
import { reactExportFixture } from '../reactExport/reactExportFixture';
import {
  isImported,
  listSpecs,
  parseSampleCsv,
  parseSampleJson,
  recordsFor,
  SAMPLE_COUNT,
  sampleDataCommand,
  sampleDataJson,
} from './sampleDataSets';

function ordersSpec() {
  const { document, frameIds } = reactExportFixture();
  const [spec] = listSpecs(collectDataModel(document, frameIds));
  if (!spec) throw new Error('No list');
  return { document, frameIds, spec };
}

describe('sample data sets', () => {
  it('makes up records until some are imported', () => {
    const { document, spec } = ordersSpec();
    expect(recordsFor(document, spec)).toHaveLength(SAMPLE_COUNT);
    expect(isImported(document, spec)).toBe(false);
    const withData = sampleDataCommand('Import', { Orders: [{ customer: 'Ada' }] }).do(document);
    expect(recordsFor(withData, spec)).toEqual([{ customer: 'Ada' }]);
    expect(isImported(withData, spec)).toBe(true);
    const cleared = sampleDataCommand('Clear', null).do(withData);
    expect(cleared).not.toHaveProperty('sampleData');
  });

  it('writes sample-data.json keyed by list name with every field', () => {
    const { document, frameIds } = ordersSpec();
    const json = JSON.parse(sampleDataJson(document, collectDataModel(document, frameIds))) as {
      Orders: Record<string, string>[];
    };
    expect(json.Orders).toHaveLength(SAMPLE_COUNT);
    expect(Object.keys(json.Orders[0] ?? {})).toEqual(['customer', 'amount', 'status']);
  });

  it('reads JSON and turns values into text', () => {
    expect(parseSampleJson('{"Orders":[{"customer":"Ada","amount":12}]}')).toEqual({
      Orders: [{ customer: 'Ada', amount: '12' }],
    });
    expect(() => parseSampleJson('[1,2]')).toThrow();
    expect(() => parseSampleJson('{"Orders":{"a":1}}')).toThrow();
  });

  it('reads CSV with quoted cells and a header row', () => {
    const csv = 'customer,amount\r\n"Lee, Ada","$1,200"\n"Say ""hi""",5\n\n';
    expect(parseSampleCsv(csv)).toEqual([
      { customer: 'Lee, Ada', amount: '$1,200' },
      { customer: 'Say "hi"', amount: '5' },
    ]);
    expect(() => parseSampleCsv('')).toThrow();
  });
});
