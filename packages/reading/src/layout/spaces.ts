import type { Cluster } from '../clusters.ts';
import { rowsOf as rowsByRoom, type Part, type Row } from '../lines.ts';

const isBlank = ({ text }: Cluster): boolean => text.trim() === '';

/** Shares of the size of the letters: the least room that a space takes, and more than others have. */
const LEAST = 0.03;
const MORE = 0.04;
/**
 * Inside of longer words, a share of the usual room of the spaces in the line. Less has only a letter that is set
 * a little apart, and the word goes on. Nearly all spaces below it are wrong ones; a few right ones have 0.22
 * and more. See docs/tools/pdf-to-text.md, "Spaces".
 */
const USUAL_SPACE = 0.25;
/** The same beside a small consonant alone, which is a word in none of our Latin languages: "carrying ou t". */
const USUAL_BESIDE_CONSONANT = 0.6;
const CONSONANT = /^[bcdfghjklmnpqrstvwxz]$/;
/** With fewer spaces nobody knows what is usual. */
const SPACES = 4;

/**
 * Lines whose words are parted by the room between them, and where a line is set so narrow that no room is
 * wide enough, by the spaces of the file. Some files write spaces inside of words, and some set all letters
 * apart, so a space counts only where there is more room than between the letters around it.
 */
export function rowsOf(clusters: readonly Cluster[]): Row[] {
  const rows = rowsByRoom(clusters);
  const blanks = new Map<number, Cluster[]>();
  for (const one of clusters) {
    if (!isBlank(one)) continue;
    const same = blanks.get(one.baseline);
    if (same === undefined) blanks.set(one.baseline, [one]);
    else same.push(one);
  }
  return blanks.size === 0
    ? rows
    : rows.map((parts) => parts.map((part) => withSpaces(part, blanks)));
}

/** No Arabic word begins with these: a letter whose shape the font lost can stand there as a space. */
const NEVER_FIRST = /^[ـةى\p{M}]/u;

const isLetter = ({ text }: Cluster) => /^\p{L}/u.test(text);
const middleOf = ({ left, right }: Cluster) => (left + right) / 2;

function withSpaces(part: Part, blanks: ReadonlyMap<number, readonly Cluster[]>): Part {
  const pairs = part.slice(1).flatMap((next, at) => {
    const before = part[at];
    if (before === undefined || isBlank(before) || isBlank(next)) return [];
    // An Arabic word goes on at the left.
    if (NEVER_FIRST.test(before.text)) return [];
    const [from, to] = [middleOf(before), middleOf(next)];
    const isWritten = blanks.get(before.baseline)?.some((one) => {
      const middle = middleOf(one);
      return middle > from && middle < to;
    });
    return [{ before, next, room: next.left - before.right, isWritten: isWritten === true }];
  });
  if (!pairs.some(({ isWritten }) => isWritten)) return part;
  const others = pairs.flatMap(({ isWritten, room }) => (isWritten ? [] : [room]));
  others.sort((a, b) => a - b);
  // One pair of letters in a line can stand further apart than all others.
  const usual = Math.max(0, others[Math.floor(others.length * 0.95)] ?? 0);
  const spaces = [
    ...part.flatMap((own) => (isBlank(own) ? [own.right - own.left] : [])),
    ...pairs.flatMap(({ isWritten, room }) => (isWritten && room > 0 ? [room] : [])),
  ].sort((a, b) => a - b);
  const usualSpace = spaces.length < SPACES ? 0 : (spaces[Math.floor(spaces.length / 2)] ?? 0);
  const written = pairs.filter(
    ({ isWritten, room, before: { size } }) =>
      isWritten && room > size * LEAST && room > usual + size * MORE,
  );
  const starts = new Set(written.map(({ next }) => next));
  const isEnd = (one: Cluster | undefined) => one === undefined || isBlank(one) || starts.has(one);
  /** A letter that stands alone is a word, as in the "ج ص ع" of a resolution. */
  const isAlone = (one: Cluster) => {
    const at = part.indexOf(one);
    return (starts.has(one) || isEnd(part[at - 1])) && isEnd(part[at + 1]);
  };
  const isInWord = ({ before, next, room }: (typeof written)[number]) => {
    const both = [before, next];
    if (!both.every(isLetter)) return false;
    const alone = both.filter(isAlone);
    if (alone.length === 0) return room <= usualSpace * USUAL_SPACE;
    return (
      alone.length === 1 &&
      alone.every(({ text }) => CONSONANT.test(text)) &&
      room <= usualSpace * USUAL_BESIDE_CONSONANT
    );
  };
  const found = new Map(
    written
      .filter((pair) => !isInWord(pair))
      .map(({ before, next }) => [
        next,
        { ...next, text: ' ', left: before.right, right: next.left },
      ]),
  );
  if (found.size === 0) return part;
  return part.flatMap((one) => {
    const space = found.get(one);
    return space === undefined ? [one] : [space, one];
  });
}
