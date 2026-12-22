type Direction = 'ltr' | 'rtl';

const MARK = { ltr: '\u200e', rtl: '\u200f' } as const;
const CLOSING: Readonly<Record<string, string>> = { '(': ')', '[': ']', '{': '}' };
const RIGHT_TO_LEFT = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;

/**
 * Decides for each pair of brackets which text it belongs to, and says so with invisible marks.
 * This is rule N0 of the Unicode bidirectional algorithm, which MuPDF does not have: without it,
 * the last bracket of "Chrome (12)" at the end of an Arabic line lands on the other side.
 */
export function pairBrackets(line: string, direction: Direction): string {
  const letters = Array.from(line);
  const directions = directionsOf(letters, direction);
  const marks = new Map<number, string>();
  for (const [open, close] of pairsIn(letters)) {
    const inside = new Set(directions.slice(open + 1, close).filter((one) => one !== undefined));
    if (inside.size === 0) continue;
    const before = directions.slice(0, open).findLast((one) => one !== undefined) ?? direction;
    const mark = MARK[inside.has(direction) ? direction : before];
    for (const at of [open, close]) marks.set(at, mark);
  }
  return letters
    .map((letter, at) => {
      const mark = marks.get(at) ?? '';
      return mark + letter + mark;
    })
    .join('');
}

/** For every character, unless it has none. A number goes with the letters before it. */
function directionsOf(letters: readonly string[], base: Direction): (Direction | undefined)[] {
  let last = base;
  return letters.map((letter) => {
    // Numbers in Arabic digits stay with Arabic.
    if (/\p{L}/u.test(letter) || /[٠-٩۰-۹]/u.test(letter)) {
      const own = RIGHT_TO_LEFT.test(letter) || /[٠-٩۰-۹]/u.test(letter) ? 'rtl' : 'ltr';
      if (/\p{L}/u.test(letter)) last = own;
      return own;
    }
    return /[0-9]/.test(letter) ? last : undefined;
  });
}

function pairsIn(letters: readonly string[]): [number, number][] {
  const open: { readonly at: number; readonly closing: string }[] = [];
  const pairs: [number, number][] = [];
  letters.forEach((letter, at) => {
    const closing = CLOSING[letter];
    if (closing !== undefined) {
      open.push({ at, closing });
      return;
    }
    const match = open.findLastIndex((one) => one.closing === letter);
    const opened = open[match];
    if (opened === undefined) return;
    pairs.push([opened.at, at]);
    open.length = match;
  });
  return pairs;
}
