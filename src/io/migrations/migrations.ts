// Upgrades .dxh files written by older versions of DXH Studio to the current format.
// Each format version change adds one migration from version N to N + 1.
import { CURRENT_FORMAT_VERSION } from '../../document/documentModel';
import { migrateV1ToV2 } from './migrateV1ToV2';
import { migrateV2ToV3 } from './migrateV2ToV3';
import { migrateV3ToV4 } from './migrateV3ToV4';
import { migrateV4ToV5 } from './migrateV4ToV5';
import { migrateV5ToV6 } from './migrateV5ToV6';
import { migrateV6ToV7 } from './migrateV6ToV7';
import { migrateV7ToV8 } from './migrateV7ToV8';
import { migrateV8ToV9 } from './migrateV8ToV9';
import { migrateV9ToV10 } from './migrateV9ToV10';
import { migrateV10ToV11 } from './migrateV10ToV11';
import { migrateV11ToV12 } from './migrateV11ToV12';

export type Migration = (document: Record<string, unknown>) => Record<string, unknown>;

/** Key: the version a migration upgrades from. */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  1: (document) => migrateV1ToV2(document),
  2: (document) => migrateV2ToV3(document),
  3: (document) => migrateV3ToV4(document),
  4: (document) => migrateV4ToV5(document),
  5: (document) => migrateV5ToV6(document),
  6: (document) => migrateV6ToV7(document),
  7: (document) => migrateV7ToV8(document),
  8: (document) => migrateV8ToV9(document),
  9: (document) => migrateV9ToV10(document),
  10: (document) => migrateV10ToV11(document),
  11: (document) => migrateV11ToV12(document),
};

export type MigrationResult =
  | {
      readonly ok: true;
      readonly document: Record<string, unknown>;
      readonly migratedFrom: number | null;
    }
  | {
      readonly ok: false;
      readonly reason: 'newer-version' | 'unknown-version';
      readonly version: unknown;
    };

export function migrateToCurrent(
  document: Record<string, unknown>,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  currentVersion: number = CURRENT_FORMAT_VERSION,
): MigrationResult {
  const version = document.formatVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, reason: 'unknown-version', version };
  }
  if (version > currentVersion) return { ok: false, reason: 'newer-version', version };
  let upgraded = document;
  for (let from = version; from < currentVersion; from += 1) {
    const migration = migrations[from];
    if (!migration) return { ok: false, reason: 'unknown-version', version };
    upgraded = { ...migration(upgraded), formatVersion: from + 1 };
  }
  return {
    ok: true,
    document: upgraded,
    migratedFrom: version === currentVersion ? null : version,
  };
}
