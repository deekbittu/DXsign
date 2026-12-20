// The DXH Studio IndexedDB database (through Dexie). Each table is added here with a new
// schema version, so existing browsers upgrade their data automatically.
import Dexie, { type EntityTable } from 'dexie';
import type { ErrorLogEntry, RecoverySnapshot } from '../platformAdapter';
import type { HandleFileLocation } from './fileSystemAccess';

export const DATABASE_NAME = 'dxsign';

/** Schema versions. Each new table gets a new version so existing data upgrades in place. */
const SCHEMA_VERSIONS = { errorLog: 1, recentFiles: 2, recovery: 3, settings: 4 } as const;

export interface StoredErrorLogEntry extends ErrorLogEntry {
  id?: number;
}

export interface StoredRecentFile {
  id?: number;
  name: string;
  openedAt: string;
  location: HandleFileLocation;
}

export interface StoredSetting {
  key: string;
  value: unknown;
}

export type DxsignDatabase = Dexie & {
  settings: EntityTable<StoredSetting, 'key'>;
  errorLog: EntityTable<StoredErrorLogEntry, 'id'>;
  recentFiles: EntityTable<StoredRecentFile, 'id'>;
  recovery: EntityTable<RecoverySnapshot, 'documentId'>;
};

export function openDxsignDatabase(name: string = DATABASE_NAME): DxsignDatabase {
  const database = new Dexie(name) as DxsignDatabase;
  database.version(SCHEMA_VERSIONS.errorLog).stores({
    errorLog: '++id, time',
  });
  database.version(SCHEMA_VERSIONS.recentFiles).stores({
    recentFiles: '++id, openedAt, name',
  });
  database.version(SCHEMA_VERSIONS.recovery).stores({
    recovery: 'documentId, savedAt',
  });
  database.version(SCHEMA_VERSIONS.settings).stores({
    settings: 'key',
  });
  return database;
}
