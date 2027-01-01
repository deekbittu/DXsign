// Version 9 to 10: prototype links on layers, scrolling and overlay settings on frames,
// fixed layers, and start flows and presentation settings on pages. Older files have none
// of these, so nothing changes.
import type { Migration } from './migrations';

export const migrateV9ToV10: Migration = (document) => document;
