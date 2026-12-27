// Version 3 to 4: groups were added as a new layer type. Version 3 files have no groups,
// so nothing in them changes apart from the version number.
import type { Migration } from './migrations';

export const migrateV3ToV4: Migration = (document) => ({ ...document });
