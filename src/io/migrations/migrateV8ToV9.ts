// Version 8 to 9: layers may list export settings (format, scale, file name suffix).
// Older files have none, so nothing changes.
import type { Migration } from './migrations';

export const migrateV8ToV9: Migration = (document) => document;
