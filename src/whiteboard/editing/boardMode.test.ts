// Checks which shortcuts work on boards and on designs.
import { worksInDocument } from './boardMode';

describe('worksInDocument', () => {
  it('keeps design-only tools and modes off boards', () => {
    expect(worksInDocument('frame', true)).toBe(false);
    expect(worksInDocument('prototypeMode', true)).toBe(false);
    expect(worksInDocument('sticky', true)).toBe(true);
    expect(worksInDocument('undo', true)).toBe(true);
  });

  it('keeps the sticky note tool off designs', () => {
    expect(worksInDocument('sticky', false)).toBe(false);
    expect(worksInDocument('frame', false)).toBe(true);
  });
});
