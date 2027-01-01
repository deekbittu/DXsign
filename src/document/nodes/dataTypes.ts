// Data marks for code export: which frames and groups are lists of records or forms, and
// which text layers show a field. The React export turns them into typed API calls, and
// the HTML prototype fills them with sample data.

export const DATA_ROLES = ['list', 'item', 'field', 'form'] as const;
export type DataRole = (typeof DATA_ROLES)[number];

/** What kind of made-up value a field shows in sample data. */
export const SAMPLE_KINDS = [
  'text',
  'name',
  'email',
  'phone',
  'company',
  'address',
  'date',
  'amount',
  'number',
  'status',
] as const;
export type SampleKind = (typeof SAMPLE_KINDS)[number];

export interface DataBinding {
  readonly role: DataRole;
  /** The list, form or field name used in code, such as "orders" or "email". */
  readonly name: string;
  /** Fields only: the kind of sample value to show. */
  readonly sample?: SampleKind;
}

/** One sample record: field name to the text it shows. */
export type SampleRecord = Readonly<Record<string, string>>;

/** Sample records for the HTML prototype, keyed by list name. */
export type SampleData = Readonly<Record<string, readonly SampleRecord[]>>;
