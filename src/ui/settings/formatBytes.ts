// Formats a number of bytes for people, such as "12.4 MB".

const BYTES_PER_UNIT = 1024;
const UNITS = ['bytes', 'KB', 'MB', 'GB', 'TB'] as const;
const DECIMALS_FOR_SMALL_VALUES = 1;
const SMALL_VALUE_LIMIT = 10;

export function formatBytes(bytes: number): string {
  let value = Math.max(0, bytes);
  let unitIndex = 0;
  while (value >= BYTES_PER_UNIT && unitIndex < UNITS.length - 1) {
    value /= BYTES_PER_UNIT;
    unitIndex += 1;
  }
  const decimals = unitIndex > 0 && value < SMALL_VALUE_LIMIT ? DECIMALS_FOR_SMALL_VALUES : 0;
  return `${value.toFixed(decimals)} ${UNITS[unitIndex] ?? 'bytes'}`;
}
