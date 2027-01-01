import type { FileMarkOnPage } from '@pdf-tools/pdf-core';
import { expect, test } from 'vitest';
import { isOnMark } from './hits.ts';

const mark = (more: Partial<FileMarkOnPage>): FileMarkOnPage => ({
  ...{ id: 0, kind: 'box', text: '', isHidden: false, replies: [], isInk: false },
  box: { x: 100, y: 100, width: 80, height: 40 },
  can: { move: true, recolour: true, note: true },
  isHollow: false,
  ...more,
});
const at = (x: number, y: number) => ({ x, y });

test('a mark along words is there on its lines, and not between them', () => {
  const words = mark({
    kind: 'highlight',
    areas: [
      { x: 100, y: 100, width: 80, height: 10 },
      { x: 100, y: 130, width: 20, height: 10 },
    ],
  });
  expect(isOnMark(words, at(170, 105))).toBe(true);
  expect(isOnMark(words, at(170, 135))).toBe(false);
});

test('a drawing is there near its lines, also one of a single point', () => {
  const ink = mark({
    kind: 'ink',
    lines: [
      [
        [100, 100],
        [180, 140],
      ],
      [[110, 138]],
    ],
  });
  expect(isOnMark(ink, at(141, 118))).toBe(true);
  expect(isOnMark(ink, at(170, 105))).toBe(false);
  expect(isOnMark(ink, at(112, 139))).toBe(true);
});

test('a frame is there on its line, and a filled one everywhere', () => {
  expect(isOnMark(mark({}), at(140, 120))).toBe(true);
  const frame = mark({ isHollow: true });
  expect(
    [at(140, 120), at(102, 120), at(97, 120), at(90, 120)].map((spot) => isOnMark(frame, spot)),
  ).toEqual([false, true, true, false]);
  const oval = mark({ isHollow: true, kind: 'oval' });
  expect(
    [at(140, 120), at(102, 120), at(103, 103), at(140, 138)].map((spot) => isOnMark(oval, spot)),
  ).toEqual([false, true, false, true]);
});
