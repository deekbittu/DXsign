// The DXsign IndexedDB database (through Dexie). Each table is added here with a new
// schema version, so existing browsers upgrade their data automatically.
import Dexie, { type EntityTable } from 'dexie';
import type { ErrorLogEntry } from '../platformAdapter';
import type { HandleFileLocation } from './fileSystemAccess';

export const DATABASE_NAME = 'dxsign';

export interface StoredErrorLogEntry extends ErrorLogEntry {
  id?: number;
}

export interface StoredRecentFile {
  id?: number;
  name: string;
  openedAt: string;
  location: HandleFileLocation;
}

export type DxsignDatabase = Dexie & {
  errorLog: EntityTable<StoredErrorLogEntry, 'id'>;
  recentFiles: EntityTable<StoredRecentFile, 'id'>;
};

export function openDxsignDatabase(name: string = DATABASE_NAME): DxsignDatabase {
  const database = new Dexie(name) as DxsignDatabase;
  database.version(1).stores({
    errorLog: '++id, time',
  });
  database.version(2).stores({
    recentFiles: '++id, openedAt, name',
  });
  return database;
}
