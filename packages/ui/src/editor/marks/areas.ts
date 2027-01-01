import type { PlacedWord, WordArea } from '@pdf-tools/pdf-core';
import { isRtlWord, type Range } from '../search.ts';

/** Cells of a row stand further apart than this, in heights of the line. */
const NEAR = 1.5;

/** A span along the line, and one across it. */
type Spans = readonly [from: number, to: number, top: number, bottom: number];

/** Where selected letters are on their page: an area for each line, or for each cell of a row. */
export function areasOf(words: readonly PlacedWord[], [from, to]: Range): WordArea[] {
  const areas: { line: number; turn: number; spans: Spans }[] = [];
  for (const word of words) {
    const [first, last] = [
      Math.max(from - word.from, 0),
      Math.min(to - word.from, word.text.length),
    ];
    if (first >= last) continue;
    const { line, turn = 0 } = word;
    const spans = spansOf(word, first, last);
    const before = areas.at(-1);
    const [a, b, top, bottom] = spans;
    if (
      before?.line === line &&
      before.turn === turn &&
      Math.max(a - before.spans[1], before.spans[0] - b) < (bottom - top) * NEAR
    ) {
      const [c, d, above, below] = before.spans;
      before.spans = [
        Math.min(a, c),
        Math.max(b, d),
        Math.min(top, above),
        Math.max(bottom, below),
      ];
    } else areas.push({ line, turn, spans });
  }
  return areas.map(({ turn, spans: [a, b, top, bottom] }) => {
    const [along, across] = [
      { at: a, length: b - a },
      { at: top, length: bottom - top },
    ] as const;
    const [x, y] = isUpright(turn) ? [across, along] : [along, across];
    return {
      ...{ x: x.at, y: y.at, width: x.length, height: y.length },
      ...(turn === 0 ? {} : { turn }),
    };
  });
}

const quarterOf = (turn: number) => ((Math.round(turn / 90) % 4) + 4) % 4;
const isUpright = (turn: number) => quarterOf(turn) % 2 === 1;

/** Of some letters of a word, as if all of them were as wide. */
function spansOf({ text, box, turn = 0 }: PlacedWord, first: number, last: number): Spans {
  const [left, top, right, bottom] = box;
  const [start, end, above, below] = isUpright(turn)
    ? [top, bottom, left, right]
    : [left, right, top, bottom];
  const share = (letters: number) => ((end - start) * letters) / text.length;
  // Read towards the end of the page's axis, or back.
  const isBack = quarterOf(turn) >= 2 !== isRtlWord(text);
  return isBack
    ? [end - share(last), end - share(first), above, below]
    : [start + share(first), start + share(last), above, below];
}
