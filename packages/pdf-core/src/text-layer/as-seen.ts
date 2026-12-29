type Direction = 'ltr' | 'rtl';

/**
 * The classes of the bidirectional algorithm of Unicode (UAX #9) that text without marks for the direction
 * can have: left, right, Arabic letter, number, Arabic number, what stands before, beside and inside a
 * number, a mark, and everything else.
 */
type Class = 'L' | 'R' | 'AL' | 'EN' | 'AN' | 'ES' | 'ET' | 'CS' | 'NSM' | 'ON';

const CLASSES: readonly (readonly [Class, RegExp])[] = [
  ['NSM', /\p{M}/u],
  ['EN', /[0-9۰-۹]/],
  ['AN', /[٠-٩٫٬]/],
  ['ES', /[-+]/],
  ['ET', /[#$%٪°‰\p{Sc}]/u],
  ['CS', /[,./:،\u00A0]/],
  // Signs of Arabic writing, such as its question mark, count as its letters.
  ['AL', /[\p{Script=Arabic}؟؛ـ]/u],
  ['R', /\p{Script=Hebrew}/u],
  ['L', /[\p{L}\p{Nl}]/u],
];
const classOf = (letter: string): Class =>
  CLASSES.find(([, pattern]) => pattern.test(letter))?.[0] ?? 'ON';

const OPENING = '([{«‹“';
const CLOSING = ')]}»›”';
/** The other one of two brackets: what stands in Arabic text as "(" is seen as ")". */
const mirrored = (letter: string): string => {
  const [open, close] = [OPENING.indexOf(letter), CLOSING.indexOf(letter)];
  // Curved quotation marks have no direction in Unicode, so nothing turns them round.
  if (open >= 0 && letter !== '“') return CLOSING[open] ?? letter;
  if (close >= 0 && letter !== '”') return OPENING[close] ?? letter;
  if (letter === '<') return '>';
  return letter === '>' ? '<' : letter;
};

/**
 * The words of a line, each with its letters in the order in which they are seen from the left. Readers of
 * PDF files expect them so, and put them in the order in which they are read. Words are typed letter by
 * letter, and stay in the order in which they came. How a word is seen depends on its line: in Arabic, the
 * dot after "2014" stands on its left.
 */
export function asSeen(words: readonly string[], direction: Direction): string[] {
  const letters = words.map((word) => Array.from(word));
  const levels = levelsOf(letters.flatMap((word) => [...word, ' ']).slice(0, -1), direction);
  let start = 0;
  return letters.map((word) => {
    const own = levels.slice(start, start + word.length);
    start += word.length + 1;
    return inOrder(word, own);
  });
}

/** Rule L2: from the deepest level up, everything at it or deeper is turned round. Rule L4: brackets. */
function inOrder(word: readonly string[], levels: readonly number[]): string {
  let shown = word.map((letter, at) => ({ letter, level: levels[at] ?? 0 }));
  for (let level = Math.max(0, ...levels); level > 0; level--) {
    const next: typeof shown = [];
    for (let at = 0; at < shown.length;) {
      let to = at;
      while ((shown[to]?.level ?? 0) >= level) to++;
      next.push(...(to > at ? shown.slice(at, to).reverse() : shown.slice(at, at + 1)));
      at = Math.max(to, at + 1);
    }
    shown = next;
  }
  return shown.map(({ letter, level }) => (level % 2 === 1 ? mirrored(letter) : letter)).join('');
}

function levelsOf(letters: readonly string[], direction: Direction): number[] {
  const base = direction === 'rtl' ? 1 : 0;
  const own = base === 1 ? 'R' : 'L';
  const classes = withNumbers(letters.map(classOf), own);
  pairBrackets(letters, classes, own);
  // Rules N1 and N2: what has no direction goes with its neighbours if they agree, and else with the line.
  for (let at = 0; at < classes.length;) {
    if (sideOf(classes[at]) !== undefined) {
      at++;
      continue;
    }
    let to = at;
    while (to < classes.length && sideOf(classes[to]) === undefined) to++;
    const [before, after] = [sideOf(classes[at - 1]) ?? own, sideOf(classes[to]) ?? own];
    classes.fill(before === after ? before : own, at, to);
    at = to;
  }
  // Rules I1 and I2.
  return classes.map((one) => {
    if (one === 'L') return base === 0 ? 0 : 2;
    if (one === 'R') return 1;
    return 2;
  });
}

/** The side of everything that has one. Numbers count as right. */
const sideOf = (one: Class | undefined): 'L' | 'R' | undefined => {
  if (one === 'L') return 'L';
  return one === 'R' || one === 'EN' || one === 'AN' ? 'R' : undefined;
};

/** Rules W1 to W7: marks, numbers, and the signs that belong to a number. */
function withNumbers(classes: Class[], own: 'L' | 'R'): Class[] {
  for (const [at, one] of classes.entries())
    if (one === 'NSM') classes[at] = classes[at - 1] ?? own;
  let strong: Class = own;
  for (const [at, one] of classes.entries()) {
    if (one === 'L' || one === 'R' || one === 'AL') strong = one;
    else if (one === 'EN' && strong === 'AL') classes[at] = 'AN';
  }
  for (const [at, one] of classes.entries()) {
    const [before, after] = [classes[at - 1], classes[at + 1]];
    const isInside = before === after && (before === 'EN' || (before === 'AN' && one === 'CS'));
    if ((one === 'ES' || one === 'CS') && isInside) classes[at] = before;
  }
  for (const step of [1, -1])
    for (let at = step > 0 ? 0 : classes.length - 1; at in classes; at += step)
      if (classes[at] === 'ET' && classes[at - step] === 'EN') classes[at] = 'EN';
  strong = own;
  return classes.map((one) => {
    if (one === 'L' || one === 'R' || one === 'AL') strong = one;
    if (one === 'AL') return 'R';
    if (one === 'EN') return strong === 'L' ? 'L' : 'EN';
    return one === 'ES' || one === 'ET' || one === 'CS' ? 'ON' : one;
  });
}

/** Rule N0: both brackets of a pair go the same way, by what stands between them. */
function pairBrackets(letters: readonly string[], classes: Class[], own: 'L' | 'R'): void {
  const open: { readonly at: number; readonly closing: string }[] = [];
  const pairs: (readonly [number, number])[] = [];
  for (const [at, letter] of letters.entries()) {
    const place = '([{'.indexOf(letter);
    if (place >= 0) open.push({ at, closing: ')]}'[place] ?? '' });
    else if (')]}'.includes(letter)) {
      const found = open.findLastIndex(({ closing }) => closing === letter);
      const pair = open[found];
      if (pair === undefined) continue;
      pairs.push([pair.at, at]);
      open.length = found;
    }
  }
  for (const [from, to] of pairs.sort(([one], [other]) => one - other)) {
    const inside = classes.slice(from + 1, to).map(sideOf);
    let side: 'L' | 'R' | undefined = inside.includes(own) ? own : undefined;
    if (side === undefined && inside.some((one) => one !== undefined)) {
      const before = classes.slice(0, from).findLast((one) => sideOf(one) !== undefined);
      side = sideOf(before) ?? own;
    }
    if (side !== undefined) classes[from] = classes[to] = side;
  }
}
