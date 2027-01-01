// Version 10 to 11: handoff fields. Frames can be marked ready for dev (`readyForDev`).
// Older files have no marks, so nothing changes.
import type { Migration } from './migrations';

export const migrateV10ToV11: Migration = (document) => document;
