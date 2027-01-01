// Builds the React export test design (an Orders screen with a list of rows, a Sign up
// form and links) as .dxh text, for the HTML prototype end-to-end test.
import { reactExportFixture } from '../../src/inspect/reactExport/reactExportFixture';
import { writeDxh } from '../../src/io/writeDxh';

export function buildListDocument(): string {
  const { document } = reactExportFixture();
  return writeDxh({ ...document, name: 'Shop' });
}
