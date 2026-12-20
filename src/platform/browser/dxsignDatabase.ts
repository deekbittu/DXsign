// The DXsign IndexedDB database (through Dexie). Each table is added here with a new
// schema version, so existing browsers upgrade their data automatically.
import Dexie, { type EntityTable } from 'dexie';
import type { ErrorLogEntry } from '../platformAdapter';

export const DATABASE_NAME = 'dxsign';

export interface StoredErrorLogEntry extends ErrorLogEntry {
  id?: number;
}

export type DxsignDatabase = Dexie & {
  errorLog: EntityTable<StoredErrorLogEntry, 'id'>;
};

export function openDxsignDatabase(name: string = DATABASE_NAME): DxsignDatabase {
  const database = new Dexie(name) as DxsignDatabase;
  database.version(1).stores({
    errorLog: '++id, time',
  });
  return database;
}
