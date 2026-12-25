import { expect, test } from 'vitest';
import {
  addBoxes,
  changeBox,
  groupPlaces,
  noBoxes,
  redactMarks,
  removeBox,
} from './redact-boxes.ts';

const page = { width: 600, height: 800 };
const box = { x: 60, y: 80, width: 120, height: 40 };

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
