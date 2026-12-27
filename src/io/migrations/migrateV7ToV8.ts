// Version 7 to 8: styles, variables and components were added. Files get an empty style
// list and a variable set with one Default mode; layers need no change.
import { DEFAULT_MODE_ID } from '../../document/library/libraryTypes';
import type { Migration } from './migrations';

const DEFAULT_MODE_NAME = 'Default';

export const migrateV7ToV8: Migration = (document) => ({
  ...document,
  styles: {},
  variables: { modes: [{ id: DEFAULT_MODE_ID, name: DEFAULT_MODE_NAME }], variables: {} },
});
