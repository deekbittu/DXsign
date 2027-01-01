// Checks that sample values look like their kind and repeat for the same index.
import { SAMPLE_KINDS } from '../../document/nodes/dataTypes';
import { sampleRecords, sampleValue } from './sampleGenerators';

describe('sample generators', () => {
  it('makes a value of each kind, the same every time', () => {
    for (const kind of SAMPLE_KINDS) {
      expect(sampleValue(kind, 3)).not.toBe('');
      expect(sampleValue(kind, 3)).toBe(sampleValue(kind, 3));
    }
    expect(sampleValue('email', 0)).toMatch(/^[a-z]+\.[a-z]+@example\.com$/);
    expect(sampleValue('date', 0)).toBe('2026-01-05');
    expect(sampleValue('amount', 1)).toMatch(/^\$\d+\.\d{2}$/);
    expect(sampleValue('phone', 0)).toBe('+1 (555) 555-0100');
  });

  it('builds records with every field', () => {
    const records = sampleRecords(
      [
        { name: 'customer', kind: 'name' },
        { name: 'total', kind: 'amount' },
      ],
      3,
    );
    expect(records).toHaveLength(3);
    expect(Object.keys(records[0] ?? {})).toEqual(['customer', 'total']);
  });
});
