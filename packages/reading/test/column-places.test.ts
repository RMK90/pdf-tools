import { expect, test } from 'vitest';
import { columnsApart, partedAtTops } from '../src/layout/at-columns.ts';
import type { Line } from '../src/layout/lines.ts';
import type { Box } from './pages.ts';

const rows = (count: number, left: number, right: number): Box[] =>
  Array.from({ length: count }, () => [left, 0, right, 10]);

test('columns stand where most of their lines do, whatever runs over two of them', () => {
  const lines = [
    ...rows(20, 40, 180),
    ...rows(3, 50, 160),
    ...rows(18, 200, 340),
    ...rows(15, 360, 498),
    // A heading over two columns, and the cells of a table beside the middle one.
    ...rows(1, 200, 480),
    ...rows(3, 150, 340),
  ];
  expect(columnsApart(lines, 3, false).map(([left, , right]) => [left, right])).toEqual([
    [40, 180],
    [200, 340],
    [360, 498],
  ]);
});

test('from the right they are found by where their lines begin there', () => {
  const lines = [
    ...rows(9, 270, 500),
    ...rows(2, 400, 500),
    ...rows(8, 20, 240),
    ...rows(1, 100, 500),
  ];
  expect(columnsApart(lines, 2, true).map(([left, , right]) => [left, right])).toEqual([
    [270, 500],
    [20, 240],
  ]);
});

test('there are no more than stand beside each other', () => {
  const lines = [...rows(9, 36, 295), ...rows(8, 317, 576), ...rows(3, 60, 295)];
  expect(columnsApart(lines, 3, false).map(([left, , right]) => [left, right])).toEqual([
    [36, 295],
    [317, 576],
  ]);
});

test('lines of a table that reach into the next column do not make one wider', () => {
  const lines = [...rows(12, 40, 180), ...rows(4, 40, 330), ...rows(14, 200, 340)];
  expect(columnsApart(lines, 2, false).map(([left, , right]) => [left, right])).toEqual([
    [40, 180],
    [200, 340],
  ]);
});

test('a table in a column makes it as wide as its last cells', () => {
  const lines = [
    ...rows(20, 40, 180),
    ...rows(20, 200, 260),
    ...rows(20, 290, 340),
    ...rows(25, 360, 498),
  ];
  expect(columnsApart(lines, 3, false).map(([left, , right]) => [left, right])).toEqual([
    [40, 180],
    [200, 340],
    [360, 498],
  ]);
});

test('a line that begins far outside the column of its text is another text', () => {
  const at = (baseline: number, left: number, right = left + 250): Line => ({
    cells: [],
    box: [left, baseline - 7, right, baseline],
    isRtl: false,
    size: 9,
    baseline,
    isBold: false,
  });
  const text = [at(717, 325), at(727, 315)];
  expect(partedAtTops([...text, at(759, 42, 570)]).map(({ length }) => length)).toEqual([2, 1]);
  // A first line can be far in, and the next begins at the margin.
  expect(partedAtTops([at(717, 400), at(727, 315)])).toHaveLength(1);
  // The last line of a text over two columns stands right below the others.
  expect(partedAtTops([...text, at(737, 42)])).toHaveLength(1);
});
