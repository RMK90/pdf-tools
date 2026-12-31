import { expect, test } from 'vitest';
import type { StampInput } from '../model.ts';
import { joinStamps } from './parts.ts';

const stamps = (...colours: readonly number[]): StampInput => ({
  contents: colours.map((red) => ({
    ...{ type: 'strokes', size: [1, 1], color: [red, 0, 0], strokes: [] },
  })),
  places: colours.map((_, content) => ({ content, page: content, at: [0, 0] })),
});

test('what several parts put on the pages is written in one go, each place with its own content', () => {
  const joined = joinStamps([stamps(0.1, 0.2), stamps(), stamps(0.3)]);
  expect(joined.contents).toHaveLength(3);
  expect(joined.places.map(({ content, page }) => [content, page])).toEqual([
    [0, 0],
    [1, 1],
    [2, 0],
  ]);
});
