// Units for web code: pixels, or rem based on the usual 16 px browser font size.
import { codeNumber } from './codeShared';

export type WebUnit = 'px' | 'rem';
export const WEB_UNITS: readonly WebUnit[] = ['px', 'rem'];

const PX_PER_REM = 16;

export function webLength(value: number, unit: WebUnit): string {
  if (value === 0) return '0';
  return unit === 'rem' ? `${codeNumber(value / PX_PER_REM)}rem` : `${codeNumber(value)}px`;
}
