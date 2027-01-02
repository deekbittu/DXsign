// Version 11 to 12: whiteboards. Frames can be sticky notes (`sticky`) on board documents.
// Older files have no sticky notes, so nothing changes.
import type { Migration } from './migrations';

export const migrateV11ToV12: Migration = (document) => document;
