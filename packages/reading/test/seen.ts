import type { Letter } from '../src/letter.ts';

export interface SeenLine {
  /** What stands on the page, from left to right. A tab is a wide gap. */
  readonly seen: string;
  readonly left?: number;
  readonly y?: number;
  readonly turn?: number;
}

/** Letters of ten points, each half as wide, as an engine would find them on a page. */
export function lettersFrom(...lines: (string | SeenLine)[]): Letter[] {
  return lines.flatMap((line, at) => {
    const {
      seen,
      left = 50,
      y = 100 + at * 14,
      turn = 0,
    } = typeof line === 'string' ? { seen: line } : line;
    const letters: Letter[] = [];
    let x = left;
    // A mark belongs to the letter before it.
    for (const text of seen.match(/\P{M}\p{M}*/gu) ?? []) {
      if (text === '\t') {
        x += 40;
        continue;
      }
      letters.push({
        text,
        left: x,
        right: x + 5,
        top: y - 9,
        bottom: y + 2,
        baseline: y,
        size: 10,
        turn,
        isFirst: letters.length === 0,
      });
      x += 5;
    }
    return letters;
  });
}

/** How a line in Arabic looks from left to right, when nothing in it runs the other way. */
export const mirrored = (text: string) => (text.match(/\P{M}\p{M}*/gu) ?? []).reverse().join('');
