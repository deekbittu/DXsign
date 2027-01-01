// Checks smart animate: matching layers by name and place, in-between values, and fading
// layers that only one frame has.
import { sampleDesign } from '../../testing/sampleDesign';
import { matchLayers, smartAnimateFrame } from './smartAnimate';
import { mixColor, tweenNode } from './tween';

describe('smart animate', () => {
  it('mixes numbers and colours halfway', () => {
    expect(mixColor('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixColor('#ff0000', 'red', 0.5)).toBe('red');
    const { frame } = sampleDesign();
    const moved = { ...frame, x: frame.x + 100, opacity: 0 };
    const half = tweenNode(frame, moved, 0.5);
    expect(half.x).toBe(frame.x + 50);
    expect(half.opacity).toBe(0.5);
  });

  it('matches layers by name and fades the rest', () => {
    const { document, pageId, frame, inner } = sampleDesign();
    const copyId = 'frame-copy';
    const innerCopy = { ...inner, id: 'inner-copy', parentId: copyId, x: inner.x + 40 };
    const extra = { ...inner, id: 'extra', name: 'Only here', parentId: copyId };
    const copy = { ...frame, id: copyId, childIds: [innerCopy.id, extra.id] };
    const both = {
      ...document,
      nodes: { ...document.nodes, [copyId]: copy, [innerCopy.id]: innerCopy, [extra.id]: extra },
    };
    const matches = matchLayers(both, frame.id, copyId);
    expect(matches.get(innerCopy.id)).toBe(inner.id);
    expect(matches.get(copyId)).toBe(frame.id);
    expect(matches.has(extra.id)).toBe(false);

    const pair = { fromId: frame.id, toId: copyId };
    const { arriving, leftovers } = smartAnimateFrame(both, pageId, pair, matches, 0.25);
    expect(arriving.nodes[innerCopy.id]?.x).toBe(inner.x + 10);
    expect(arriving.nodes[extra.id]?.opacity).toBeCloseTo(extra.opacity * 0.25);
    expect(leftovers.nodes[inner.id]?.visible).toBe(false);
    expect(leftovers.nodes[frame.id]?.fills).toEqual([]);
  });
});
