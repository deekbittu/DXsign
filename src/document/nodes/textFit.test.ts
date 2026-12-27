// Checks how text boxes follow their text: auto width measures both sides, auto height
// only the height, fixed boxes keep their size, and resizing by hand changes the sizing.
import { createText } from './createNode';
import type { TextNode } from './nodeTypes';
import { fitTextNode, setTextMeasurer } from './textFit';

const CHARACTER_WIDTH = 10;
const LINE_HEIGHT = 20;

/** A pretend font: every character is 10 wide, lines are 20 high and wrap by width. */
function fakeMeasurer(node: TextNode, maxWidth: number | null) {
  const longest = Math.max(...node.characters.split('\n').map((line) => line.length));
  const width = longest * CHARACTER_WIDTH;
  const lines = maxWidth === null ? 1 : Math.max(1, Math.ceil(width / maxWidth));
  return { width, height: lines * LINE_HEIGHT };
}

function textNode(sizing: TextNode['sizing']): TextNode {
  const placement = { parentId: 'page_1', x: 0, y: 0, width: 100, height: 40 };
  return { ...createText(placement, sizing), characters: 'Hello world' };
}

describe('fitTextNode', () => {
  beforeEach(() => {
    setTextMeasurer(fakeMeasurer);
  });
  afterEach(() => {
    setTextMeasurer(null);
  });

  it('measures auto width and auto height boxes, and leaves fixed boxes alone', () => {
    expect(fitTextNode(textNode('auto-width'))).toMatchObject({ width: 110, height: 20 });
    expect(fitTextNode(textNode('auto-height'))).toMatchObject({ width: 100, height: 40 });
    expect(fitTextNode(textNode('fixed'))).toMatchObject({ width: 100, height: 40 });
  });

  it('switches to wrapping or a fixed box when resized by hand', () => {
    const wider = fitTextNode({ ...textNode('auto-width'), width: 60 }, { width: 60 });
    expect(wider).toMatchObject({ sizing: 'auto-height', width: 60, height: 40 });
    const taller = fitTextNode({ ...textNode('auto-height'), height: 90 }, { height: 90 });
    expect(taller).toMatchObject({ sizing: 'fixed', height: 90 });
  });

  it('keeps the size it has when no measurer is registered', () => {
    setTextMeasurer(null);
    expect(fitTextNode(textNode('auto-width'))).toMatchObject({ width: 100, height: 40 });
  });
});
