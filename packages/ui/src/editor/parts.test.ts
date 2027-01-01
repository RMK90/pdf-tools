import { expect, test } from 'vitest';
import type { StampInput } from '../model.ts';
import { joinDrawn, joinStamps } from './parts.ts';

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

test('so are marks along words and drawings, which have the contents', () => {
  const stamp = { page: 0, kind: 'stamp', at: [0, 0], size: [1, 1], name: 'Image' } as const;
  const words = { page: 0, kind: 'highlight', fill: 'yellow', areas: [] } as const;
  const picture = { type: 'strokes', size: [1, 1], color: [0, 0, 0], strokes: [] } as const;
  const joined = joinDrawn([
    { contents: [], annotations: [words] },
    { contents: [picture], annotations: [{ ...stamp, content: 0 }] },
    { contents: [picture], annotations: [{ ...stamp, content: 0 }] },
  ]);
  expect(joined?.contents).toHaveLength(2);
  expect(joined?.annotations).toEqual([words, { ...stamp, content: 0 }, { ...stamp, content: 1 }]);
  expect(joinDrawn([{ contents: [], annotations: [] }])).toBeUndefined();
});
