// Checks how much of the design image is redrawn after a pan, a zoom or an edit.
import { planContentUpdate, type ContentView } from './contentPlan';

const view: ContentView = {
  camera: { offsetX: 0, offsetY: 0, zoom: 1 },
  backgroundColor: '#1e1e1e',
  cssWidth: 800,
  cssHeight: 600,
  pixelRatio: 1,
};
const noChanges = { full: false, areas: [] };
const panned = (x: number, y: number, zoom = 1): ContentView => ({
  ...view,
  camera: { offsetX: x, offsetY: y, zoom },
});

describe('planContentUpdate', () => {
  it('redraws everything the first time and after a zoom', () => {
    expect(planContentUpdate(null, view, noChanges)).toEqual({ kind: 'full' });
    expect(planContentUpdate(view, panned(0, 0, 2), noChanges)).toEqual({ kind: 'full' });
  });

  it('moves the image on a pan and redraws only the uncovered strip', () => {
    expect(planContentUpdate(view, panned(10, 0), noChanges)).toEqual({
      kind: 'partial',
      shift: { x: 10, y: 0 },
      areas: [{ x: -10, y: 0, width: 10, height: 600 }],
    });
  });

  it('redraws everything after a pan by part of a pixel or by more than the view', () => {
    expect(planContentUpdate(view, panned(0.5, 0), noChanges)).toEqual({ kind: 'full' });
    expect(planContentUpdate(view, panned(900, 0), noChanges)).toEqual({ kind: 'full' });
  });

  it('redraws the changed layers when the view is still', () => {
    const area = { x: 5, y: 5, width: 10, height: 10 };
    expect(planContentUpdate(view, view, { full: false, areas: [area] })).toEqual({
      kind: 'partial',
      shift: null,
      areas: [area],
    });
  });
});
