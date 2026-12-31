import { expect, test } from 'vitest';
import { withoutWhite } from './background.ts';

const picture = (width: number, ...pixels: [number, number, number, number][]) => ({
  width,
  height: pixels.length / width,
  pixels: new Uint8ClampedArray(pixels.flat()),
});
const at = (from: ReturnType<typeof withoutWhite>, index: number) => [
  ...from.pixels.slice(index * 4, index * 4 + 4),
];

test('paper goes, ink stays, and what is between fades without a pale edge', () => {
  const cut = withoutWhite(
    picture(
      4,
      [255, 255, 255, 255],
      [10, 20, 120, 255],
      [130, 135, 190, 255],
      [250, 248, 240, 255],
    ),
  );
  // Cut to the ink: the paper at both ends is gone.
  expect([cut.width, cut.height]).toEqual([2, 1]);
  const [ink, edge] = [at(cut, 0), at(cut, 1)];
  expect(ink[3]).toBeGreaterThan(240);
  expect(edge[3]).toBeGreaterThan(60);
  expect(edge[3]).toBeLessThan(200);
  // Its own colour without the white in it: darker than in the photograph.
  expect(edge[0]).toBeLessThan(130);
});

test('grey paper of a photograph counts as white', () => {
  const paper = [200, 198, 190, 255] as [number, number, number, number];
  const cut = withoutWhite(picture(3, paper, [20, 20, 20, 255], paper));
  expect([cut.width, cut.height]).toEqual([1, 1]);
});

test('parts that are see-through already stay so', () => {
  const cut = withoutWhite(picture(2, [0, 0, 0, 0], [0, 0, 0, 255]));
  expect([cut.width, cut.height]).toEqual([1, 1]);
});

test('a picture that is all white is left as it is', () => {
  const white = picture(1, [255, 255, 255, 255]);
  expect(withoutWhite(white)).toEqual(white);
});

test('ink without paper keeps its colour and its soft edge, as in a signature that was saved', () => {
  for (const [red, green, blue] of [
    [13, 38, 153],
    [179, 13, 13],
    [18, 18, 26],
  ] as const) {
    const cut = withoutWhite(
      picture(
        5,
        [0, 0, 0, 0],
        [red, green, blue, 128],
        [red, green, blue, 255],
        [red, green, blue, 9],
        [0, 0, 0, 0],
      ),
    );
    // Only what holds nothing at all is cut off.
    expect([cut.width, cut.height]).toEqual([3, 1]);
    expect(at(cut, 0)).toEqual([red, green, blue, 128]);
    expect(at(cut, 1)).toEqual([red, green, blue, 255]);
    expect(at(cut, 2)).toEqual([red, green, blue, 9]);
  }
});

test('paper goes from a picture that is see-through only around its paper', () => {
  const white = [255, 255, 255, 255] as [number, number, number, number];
  const cut = withoutWhite(picture(4, [0, 0, 0, 0], white, [20, 20, 20, 255], white));
  expect([cut.width, cut.height]).toEqual([1, 1]);
});
