// Version 5 to 6: text layers were added. Version 5 files have none, so nothing in them
// changes apart from the version number.
import type { Migration } from './migrations';

export const migrateV5ToV6: Migration = (document) => ({ ...document });
