// Made-up values for sample data, generated on this computer: names, emails, phone
// numbers, companies, addresses, dates, amounts, numbers, statuses and short text. The
// same index always gives the same value, so exports and tests are repeatable.
import type { SampleKind } from '../../document/nodes/dataTypes';

const FIRST_NAMES = [
  'Asha',
  'Leo',
  'Mira',
  'Kenji',
  'Sofia',
  'Omar',
  'Priya',
  'Lucas',
  'Nia',
  'Elena',
];
const LAST_NAMES = [
  'Rao',
  'Silva',
  'Chen',
  'Okafor',
  'Novak',
  'Haddad',
  'Iyer',
  'Moreau',
  'Kim',
  'Berg',
];
const COMPANIES = [
  'Northwind',
  'Bluebird Labs',
  'Cedar & Co',
  'Lumen Works',
  'Harbor Goods',
  'Pinecrest',
];
const STREETS = [
  'Maple Street',
  'Lake Road',
  'Station Lane',
  'Hill Avenue',
  'Garden Way',
  'Mill Court',
];
const CITIES = ['Springfield', 'Riverton', 'Oakdale', 'Brookside', 'Fairview', 'Lakewood'];
const STATUSES = ['Active', 'Pending', 'Shipped', 'Delivered', 'Cancelled', 'On hold'];
const WORDS = ['quick', 'review', 'update', 'order', 'weekly', 'notes', 'plan', 'summary', 'draft'];

/** 5 January 2026, the first sample date. */
const START_DATE_MS = Date.parse('2026-01-05T00:00:00Z');
const DAY_MS = 86_400_000;
const DAYS_BETWEEN = 3;
const AMOUNT_STEP = 37.25;
const AMOUNT_BASE = 12;
const AMOUNT_RANGE = 900;
const NUMBER_STEP = 7;
const NUMBER_RANGE = 100;
const PHONE_BASE = 5550100;
const PHONE_SPLIT = 4;
const HOUSE_STEP = 13;
const HOUSE_RANGE = 200;
const CENTS = 100;
const LAST_NAME_PACE = 3;
/** Which words a sample text uses, counted from the record's index. */
const SECOND_WORD = 2;
const THIRD_WORD = 5;
const WORD_OFFSETS = [0, SECOND_WORD, THIRD_WORD] as const;
const ISO_DATE_LENGTH = 10;

function pick<T>(list: readonly T[], index: number): T {
  const value = list[index % list.length];
  if (value === undefined) throw new Error('Sample lists are never empty');
  return value;
}

function personName(index: number): [string, string] {
  // Last names step at another pace, so pairs don't repeat every ten records.
  return [pick(FIRST_NAMES, index), pick(LAST_NAMES, index * LAST_NAME_PACE + 1)];
}

function amount(index: number): string {
  const value = AMOUNT_BASE + ((index * AMOUNT_STEP) % AMOUNT_RANGE);
  return `$${(Math.round(value * CENTS) / CENTS).toFixed(2)}`;
}

function sentence(index: number): string {
  const text = WORD_OFFSETS.map((offset) => pick(WORDS, index + offset)).join(' ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function phone(index: number): string {
  const digits = String(PHONE_BASE + index);
  const last = digits.slice(-PHONE_SPLIT);
  const middle = digits.slice(0, -PHONE_SPLIT).slice(-PHONE_SPLIT + 1);
  return `+1 (555) ${middle}-${last}`;
}

function email(index: number): string {
  const [first, last] = personName(index);
  return `${first}.${last}@example.com`.toLowerCase();
}

function address(index: number): string {
  const house = 1 + ((index * HOUSE_STEP) % HOUSE_RANGE);
  return `${String(house)} ${pick(STREETS, index)}, ${pick(CITIES, index + 1)}`;
}

function date(index: number): string {
  const time = START_DATE_MS + index * DAYS_BETWEEN * DAY_MS;
  return new Date(time).toISOString().slice(0, ISO_DATE_LENGTH);
}

const GENERATORS: Readonly<Record<SampleKind, (index: number) => string>> = {
  text: sentence,
  name: (index) => personName(index).join(' '),
  email,
  phone,
  company: (index) => pick(COMPANIES, index),
  address,
  date,
  amount,
  number: (index) => String(1 + ((index * NUMBER_STEP) % NUMBER_RANGE)),
  status: (index) => pick(STATUSES, index),
};

export function sampleValue(kind: SampleKind, index: number): string {
  return GENERATORS[kind](index);
}

export interface SampleField {
  readonly name: string;
  readonly kind: SampleKind;
}

/** `count` records with a value for each field. */
export function sampleRecords(
  fields: readonly SampleField[],
  count: number,
): Record<string, string>[] {
  return Array.from({ length: count }, (_, index) =>
    Object.fromEntries(fields.map((field) => [field.name, sampleValue(field.kind, index)])),
  );
}
