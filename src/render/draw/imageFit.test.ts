// Checks where image fills sit in a layer's box for each scale mode.
import { placeImage } from './imageFit';

const wideImage = { width: 200, height: 100 };
const squareBox = { width: 100, height: 100 };

describe('placeImage', () => {
  it('covers the box and centers the crop for fill', () => {
    expect(placeImage('fill', wideImage, squareBox)).toEqual({
      scaleX: 1,
      scaleY: 1,
      x: -50,
      y: 0,
    });
  });

  it('shows the whole image, centered, for fit', () => {
    expect(placeImage('fit', wideImage, squareBox)).toEqual({
      scaleX: 0.5,
      scaleY: 0.5,
      x: 0,
      y: 25,
    });
  });

  it('fills the box exactly for stretch', () => {
    expect(placeImage('stretch', wideImage, squareBox)).toEqual({
      scaleX: 0.5,
      scaleY: 1,
      x: 0,
      y: 0,
    });
  });

  it('keeps the image size for tile and copes with empty images', () => {
    expect(placeImage('tile', wideImage, squareBox)).toEqual({ scaleX: 1, scaleY: 1, x: 0, y: 0 });
    expect(placeImage('fill', { width: 0, height: 0 }, squareBox).scaleX).toBe(1);
  });
});
