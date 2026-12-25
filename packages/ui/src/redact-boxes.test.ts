import { expect, test } from 'vitest';
import {
  addBoxes,
  boxBetween,
  changeBox,
  groupPlaces,
  noBoxes,
  redactMarks,
  removeBox,
  resizeBox,
} from './redact-boxes.ts';

const page = { width: 600, height: 800 };
const box = { x: 60, y: 80, width: 120, height: 40 };

test('a box is drawn from any corner, and stays on the page', () => {
  expect(boxBetween({ x: 100, y: 200 }, { x: 40, y: 150 }, page)).toEqual({
    x: 40,
    y: 150,
    width: 60,
    height: 50,
  });
  expect(boxBetween({ x: 500, y: 700 }, { x: 900, y: 900 }, page)).toEqual({
    x: 500,
    y: 700,
    width: 100,
    height: 100,
  });
  // A click is not a box.
  expect(boxBetween({ x: 100, y: 200 }, { x: 102, y: 203 }, page)).toBeUndefined();
});

test('width and height change by themselves', () => {
  expect(resizeBox(box, { x: 30, y: -10 }, page)).toEqual({ ...box, width: 150, height: 30 });
  expect(resizeBox(box, { x: -500, y: -500 }, page)).toEqual({ ...box, width: 4, height: 4 });
  expect(resizeBox(box, { x: 5000, y: 5000 }, page)).toEqual({ ...box, width: 540, height: 720 });
});

test('boxes are added, changed and removed, and the last one is chosen', () => {
  const two = addBoxes(noBoxes, [
    { page: 0, box },
    { page: 2, box },
  ]);
  expect(two.selected).toBe(2);
  const changed = changeBox(two, 1, { ...box, x: 0 });
  expect(changed.boxes.map(({ box: { x } }) => x)).toEqual([0, 60]);
  expect(changed.selected).toBe(1);
  const one = removeBox(changed, 1);
  expect(one.boxes.map(({ page: at }) => at)).toEqual([2]);
  expect(one.selected).toBeUndefined();
  // Keys are never used twice.
  expect(addBoxes(one, [{ page: 0, box }]).boxes.map(({ key }) => key)).toEqual([2, 3]);
});

test('the engine gets shares of the page', () => {
  expect(redactMarks(addBoxes(noBoxes, [{ page: 1, box }]), [page, page])).toEqual([
    { page: 1, box: { x: 0.1, y: 0.1, width: 0.2, height: 0.05 } },
  ]);
});

test('places with the same words are one entry, whatever the letters are like', () => {
  const place = (text: string, at: number) => ({ page: at, text, boxes: [box] });
  const groups = groupPlaces([place('Haddad', 1), place('haddad', 3), place('', 4)]);
  expect(groups.map(({ text, places }) => [text, places.length])).toEqual([
    ['Haddad', 2],
    ['', 1],
  ]);
});
