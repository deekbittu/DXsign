// Version 4 to 5: vector layers and masks (isMask) were added. Version 4 files have
// neither, so nothing in them changes apart from the version number.
import type { Migration } from './migrations';

export const migrateV4ToV5: Migration = (document) => ({ ...document });
