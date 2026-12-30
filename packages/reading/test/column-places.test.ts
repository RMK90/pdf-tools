import { expect, test } from 'vitest';
import { columnsApart } from '../src/layout/at-columns.ts';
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
