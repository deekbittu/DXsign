// Tests that Inspect mode keeps only the shortcuts that leave the document alone, plus undo.
import { describe, expect, it } from 'vitest';
import { worksInInspect } from './inspectShortcuts';

describe('worksInInspect', () => {
  it('keeps picking, zooming and mode shortcuts', () => {
    expect(worksInInspect('move')).toBe(true);
    expect(worksInInspect('zoomFit')).toBe(true);
    expect(worksInInspect('inspectMode')).toBe(true);
  });

  it('keeps undo and redo, so Ready for dev marks can be taken back', () => {
    expect(worksInInspect('undo')).toBe(true);
    expect(worksInInspect('redo')).toBe(true);
  });

  it('turns off drawing tools and layer changes', () => {
    expect(worksInInspect('rectangle')).toBe(false);
    expect(worksInInspect('delete')).toBe(false);
    expect(worksInInspect('nudge')).toBe(false);
  });
});
