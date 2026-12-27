// Version 6 to 7: constraints, layout sizing and Auto Layout were added. They are optional
// (missing means left/top, fixed, and no Auto Layout), so nothing changes but the version.
import type { Migration } from './migrations';

export const migrateV6ToV7: Migration = (document) => ({ ...document });
