import { expect, test } from 'vitest';
import { placePicture } from './layout.ts';

const layout = { page: 'image', orientation: 'auto', margin: 'none' } as const;

test('a page of the size of the picture: 96 pixels are one inch', () => {
  expect(placePicture([960, 480], layout)).toEqual({ page: [720, 360], box: [0, 0, 720, 360] });
});

test('a margin goes around the picture', () => {
  expect(placePicture([960, 480], { ...layout, margin: 'small' })).toEqual({
    page: [760, 400],
    box: [20, 20, 720, 360],
  });
});

test('a very large picture stays within the largest page that readers accept', () => {
  const { page } = placePicture([60_000, 100], layout);
  expect(page[0]).toBeCloseTo(14_400);
});

test('on paper, the picture is centred, as large as fits, and the paper turns with it', () => {
  const { page, box } = placePicture([2000, 1000], { ...layout, page: 'a4' });
  expect(page).toEqual([842, 595]);
  expect(box).toEqual([0, 87, 842, 421]);
});

test('the paper can be kept from turning', () => {
  const upright = { ...layout, page: 'letter', orientation: 'portrait' } as const;
  expect(placePicture([2000, 1000], upright).page).toEqual([612, 792]);
  expect(placePicture([10, 20], { ...upright, orientation: 'landscape' }).page).toEqual([792, 612]);
});

test('on paper, a margin stays free', () => {
  const { box } = placePicture([100, 100], { ...layout, page: 'a4', margin: 'large' });
  expect(box[0]).toBe(48);
  expect(box[2]).toBe(595 - 96);
});
