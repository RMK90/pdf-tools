import type { Box } from '../letter.ts';
import type { RecognisedLine, RecognisedPage, RecognisedWord } from '../recognised.ts';

/**
 * Text recognition takes a line between two columns for a letter, "|" or "l", or for the end of a number, and a
 * word that touches the line for one that crosses it. The lines are known here, so such signs go and the words
 * end where the line stands (docs/tools/scan-to-excel.md).
 */
export function withWordsBesideLines(page: RecognisedPage): RecognisedPage {
  const upright = (page.drawnLines ?? []).filter(
    ([left, top, right, bottom]) => bottom - top > right - left,
  );
  if (upright.length === 0) return page;
  const lines = page.lines.flatMap((line): RecognisedLine[] => {
    const words = line.words.flatMap((word) => besideLines(word, upright));
    return words.length === 0 ? [] : [{ ...line, words }];
  });
  return { ...page, lines };
}

/** What the engine makes of a line that stands alone, and at the end of a word. */
const STROKE = /^[|¦!lIiا1ا[\](){}/\\.,:;'‘’`´*_-]{1,3}$/u;
const STROKES = '[|¦!\\[\\]{}]+';
const AT_START = new RegExp(`^${STROKES}`, 'u');
const AT_END = new RegExp(`${STROKES}$`, 'u');
/** In points. */
const NARROW = 5;
const BESIDE = 4;
/** So much of a word is at one side of the line that it stands there. */
const MOST = 0.65;

function besideLines(word: RecognisedWord, upright: readonly Box[]): RecognisedWord[] {
  const [left, top, right, bottom] = word.box;
  const middle = (top + bottom) / 2;
  const near = upright
    .filter((rule) => rule[1] <= middle && rule[3] >= middle)
    .map((rule) => (rule[0] + rule[2]) / 2)
    .filter((x) => x > left - BESIDE && x < right + BESIDE);
  let own = word;
  for (const x of near) {
    const isIn = x > left - 1 && x < right + 1;
    if (isIn && right - left <= NARROW && STROKE.test(own.text)) return [];
    own = trimmed(own, x);
    if (own.text === '') return [];
    const [from, , to] = own.box;
    if (x <= from || x >= to) continue;
    const share = (x - from) / (to - from);
    if (share >= MOST) own = { ...own, box: [from, own.box[1], x - 0.5, own.box[3]] };
    else if (share <= 1 - MOST) own = { ...own, box: [x + 0.5, own.box[1], to, own.box[3]] };
    else {
      const parts = own.text.split(/[|¦]/u);
      const [one, other, ...more] = own.direction === 'rtl' ? parts.toReversed() : parts;
      if (one === undefined || other === undefined || more.length > 0) continue;
      return [
        { ...own, text: one, box: [from, own.box[1], x - 0.5, own.box[3]] as const },
        { ...own, text: other, box: [x + 0.5, own.box[1], to, own.box[3]] as const },
      ].filter(({ text }) => text !== '');
    }
  }
  return [own];
}

/** Without the signs for the line at the end where the line is. */
function trimmed(word: RecognisedWord, x: number): RecognisedWord {
  const [left, top, right, bottom] = word.box;
  const isAtLeft = x - left < right - x;
  const isAtStart = isAtLeft === (word.direction === 'ltr');
  const text = word.text.replace(isAtStart ? AT_START : AT_END, '');
  if (text === word.text) return word;
  const box: Box = isAtLeft
    ? [Math.min(Math.max(left, x + 0.5), right - 1), top, right, bottom]
    : [left, top, Math.max(Math.min(right, x - 0.5), left + 1), bottom];
  return { ...word, text, box };
}
