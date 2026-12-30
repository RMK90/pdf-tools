import type { FoundLine } from './layout.ts';
import { typedText } from './page.ts';
import type { RawLine, RawWord } from './tesseract.ts';

type Box = FoundLine['box'];

/** In heights of a line: how far two boxes of the same line are apart at most, along it and across it. */
const [ALONG, ACROSS] = [0.5, 0.12];
/** From 0 to 100: how much surer the second reading of a line has to be. */
const SURER = 5;
/** Where the first reading has nothing, the second one is sure of what it says, or it is noise. */
const SURE = 60;

/**
 * The engine finds the lines of a page in two ways, and each cuts a few of them wrong: a heading with wide
 * gaps, a line under a rule. It reads what is cut alike alike. So only these lines are read a second time,
 * each by itself: those that are cut in one way and not in the other.
 */
export function cutOtherwise(lines: readonly FoundLine[], others: readonly FoundLine[]): Box[] {
  return lines.flatMap(({ box }) => {
    const tall = box[3] - box[1];
    const isBeside = lines.some(
      ({ box: other }) =>
        other !== box && middle(box) > other[1] && middle(box) < other[3] && !meets(box, other),
    );
    const isSame = others.some(({ box: other }) =>
      box.every(
        (side, at) =>
          Math.abs(side - (other[at] ?? 0)) <= (at % 2 === 0 ? ALONG : ACROSS) * tall + 1,
      ),
    );
    // The halves of a verse, which one way takes for one line, and rightly.
    return isBeside || isSame ? [] : [box];
  });
}
const middle = (box: Box) => (box[1] + box[3]) / 2;
const meets = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0];

/** The lines of a page with the second reading of one place, where that is the surer one. */
export function withSurer(
  lines: readonly RawLine[],
  box: Box,
  again: readonly RawLine[],
): readonly RawLine[] {
  const isIn = ({ bbox }: RawWord) => {
    const [x, y] = [(bbox.x0 + bbox.x1) / 2, (bbox.y0 + bbox.y1) / 2];
    return x > box[0] && x < box[2] && y > box[1] && y < box[3];
  };
  const [first, second] = [lines, again].map((all) =>
    all.flatMap(({ words }) => words.filter(isIn)),
  ) as [RawWord[], RawWord[]];
  const [before, after] = [weighed(first), weighed(second)];
  const isBetter =
    before.letters === 0
      ? after.letters > 1 && after.sure >= SURE
      : after.sure > before.sure + SURER && after.letters >= 0.6 * before.letters;
  if (!isBetter) return lines;
  const at = lines.findIndex(({ words }) => words.some(isIn));
  const isBelow = ({ baseline }: RawLine) => baseline.y0 > box[3];
  const place = at >= 0 ? at : lines.findIndex(isBelow);
  const left = lines.map((line) =>
    line.words.some(isIn) ? { ...line, words: line.words.filter((word) => !isIn(word)) } : line,
  );
  return left
    .toSpliced(place < 0 ? left.length : place, 0, ...again)
    .filter(({ words }) => words.length > 0);
}

/** Longer words say more of how sure a line is. */
function weighed(words: readonly RawWord[]): { readonly letters: number; readonly sure: number } {
  let [letters, sum] = [0, 0];
  for (const { text, confidence } of words) {
    const { length } = typedText(text).replaceAll(/[^\p{L}\p{Nd}]/gu, '');
    letters += length;
    sum += length * confidence;
  }
  return { letters, sure: letters === 0 ? 0 : sum / letters };
}
