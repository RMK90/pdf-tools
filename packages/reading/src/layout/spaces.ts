import type { Cluster } from '../clusters.ts';
import { rowsOf as rowsByRoom, type Part, type Row } from '../lines.ts';

const isBlank = ({ text }: Cluster): boolean => text.trim() === '';

/** Shares of the size of the letters: the least room that a space takes, and more than others have. */
const LEAST = 0.03;
const MORE = 0.04;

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
    : rows.map((parts) => parts.map((part) => withSpaces(withoutSpread(part, blanks), blanks)));
}

/** No Arabic word begins with these: a letter whose shape the font lost can stand there as a space. */
const NEVER_FIRST = /^[ـةى\p{M}]/u;

const middleOf = ({ left, right }: Cluster) => (left + right) / 2;

/** Room up to this share of the size is no space where the file writes one in all other places. */
const SPREAD = 0.3;
/** So many spaces in a line say that the file writes them. */
const WRITTEN = 4;

/** Some programs set a line wider by moving letters apart within a word. */
function withoutSpread(part: Part, blanks: ReadonlyMap<number, readonly Cluster[]>): Part {
  const spaces = part.flatMap((one, at) => {
    const [before, next] = [part[at - 1], part[at + 1]];
    if (!isBlank(one) || before === undefined || next === undefined) return [];
    const isWritten = blanks
      .get(before.baseline)
      ?.some((own) => middleOf(own) > middleOf(before) && middleOf(own) < middleOf(next));
    return [{ one, before, next, isWritten: isWritten === true }];
  });
  const isInWord = ({ one, before, next }: (typeof spaces)[number]) =>
    one.right - one.left < before.size * SPREAD &&
    /^\p{Script=Latin}/u.test(before.text) &&
    /^\p{Ll}/u.test(next.text);
  const odd = spaces.filter(({ isWritten }) => !isWritten);
  if (odd.length === 0 || spaces.length - odd.length < WRITTEN || !odd.every(isInWord)) return part;
  const wrong = new Set(odd.map(({ one }) => one));
  return part.filter((one) => !wrong.has(one));
}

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
  const found = new Map(
    pairs
      .filter(
        ({ isWritten, room, before: { size } }) =>
          isWritten && room > size * LEAST && room > usual + size * MORE,
      )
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
