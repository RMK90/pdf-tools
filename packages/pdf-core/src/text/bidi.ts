/**
 * The order of a line with text in both directions, by the rules of Unicode (UAX #9), which every browser
 * follows. MuPDF follows an older form of them, and knows nothing of the line before. So a number such as
 * "2026-17" stood in the file another way round than on the screen (docs/tools/stamps.md, "The order of a line").
 */
type Direction = 'ltr' | 'rtl';

/** What the rules tell apart, by the names of Unicode. */
type Kind =
  | 'L'
  | 'R'
  | 'AL'
  | 'EN'
  | 'ES'
  | 'ET'
  | 'AN'
  | 'CS'
  | 'NSM'
  | 'BN'
  | 'B'
  | 'S'
  | 'WS'
  | 'ON'
  | keyof typeof OPENING
  | 'PDF'
  | 'PDI';

/** Signs that begin a piece with a direction of its own, unseen. */
const OPENING = { LRE: 'L', RLE: 'R', LRO: 'L', RLO: 'R', LRI: 'L', RLI: 'R', FSI: '' } as const;
const isOpening = (kind: Kind): kind is keyof typeof OPENING => kind in OPENING;
const isIsolate = (kind: Kind) => kind === 'LRI' || kind === 'RLI' || kind === 'FSI';
const isNeutral = (kind: Kind | undefined) =>
  kind === 'B' ||
  kind === 'S' ||
  kind === 'WS' ||
  kind === 'ON' ||
  kind === 'PDI' ||
  (kind !== undefined && isIsolate(kind));
/** Those that the rules take out, since they are no part of the text. */
const isOut = (kind: Kind) =>
  kind === 'BN' || kind === 'PDF' || (isOpening(kind) && !isIsolate(kind));

/** The first that fits. The letters are those that our fonts have, and a few more. */
const KINDS: readonly (readonly [Kind, RegExp])[] = [
  ['L', /[a-z\u200e]/iu],
  // Letters by their name, and signs by what they do.
  ['ON', /[\u02b9\u02ba\u02c6-\u02cf\u02ec\u0374\u2e2f\ua67f\ua717-\ua71f\ua788]/u],
  ['EN', /[0-9\u06f0-\u06f9\u00b2\u00b3\u00b9\u2070\u2074-\u2079\u2080-\u2089]/u],
  ['WS', /[ \f\u1680\u2000-\u200a\u2028\u205f\u3000]/u],
  ['CS', /[,./:\u00a0\u060c\u202f\u2044\ufe50\ufe52\ufe55\uff0c\uff0e\uff0f\uff1a]/u],
  ['ES', /[+\-\u207a\u207b\u208a\u208b\u2212\ufb29\ufe62\ufe63\uff0b\uff0d]/u],
  ['AN', /[\u0600-\u0605\u0660-\u0669\u066b\u066c\u06dd\u0890\u0891\u08e2]/u],
  ['ET', /(?![\u060b\ufdfc])[#%\u00b0\u00b1\u066a\u0609\u060a\u2030-\u2034\u212e\u2213\p{Sc}]/u],
  ['B', /[\n\r\u0085\u2029]/u],
  ['S', /[\t\v]/u],
  ['LRE', /\u202a/u],
  ['RLE', /\u202b/u],
  ['PDF', /\u202c/u],
  ['LRO', /\u202d/u],
  ['RLO', /\u202e/u],
  ['LRI', /\u2066/u],
  ['RLI', /\u2067/u],
  ['FSI', /\u2068/u],
  ['PDI', /\u2069/u],
  ['R', /\u200f/u],
  ['AL', /[\u061c\u060d\ufbb2-\ufbc2\ufdfc]/u],
  ['NSM', /[\p{Mn}\p{Me}]/u],
  ['BN', /[\p{Cc}\p{Cf}]/u],
  [
    'AL',
    /(?=[\p{L}\p{N}\u060b\u061b\u061d-\u061f\u066d\u06d4\u06fd\u06fe])[\p{Script_Extensions=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u,
  ],
  ['R', /[\p{Script=Hebrew}\p{Script=Nko}\u05be\u05c0\u05c3\u05c6]/u],
  [
    'L',
    /[\p{L}\p{Mc}\p{Nd}\p{Nl}\u0482\u0964\u0965\u0970\u10fb\u214f\ua789\ua78a\uab5b\u2336-\u237a]/u,
  ],
];
export const kindOf = (letter: string): Kind =>
  KINDS.find(([, signs]) => signs.test(letter))?.[0] ?? 'ON';

const MOST_DEEP = 125;
const MOST_BRACKETS = 63;
/** Each opening bracket with its closing one. */
const BRACKETS =
  '()[]{}\u0f3a\u0f3b\u0f3c\u0f3d\u169b\u169c\u2045\u2046\u207d\u207e\u208d\u208e\u2308\u2309\u230a\u230b\u2329\u232a\u2768\u2769\u276a\u276b\u276c\u276d\u276e\u276f\u2770\u2771\u2772\u2773\u2774\u2775\u27c5\u27c6\u27e6\u27e7\u27e8\u27e9\u27ea\u27eb\u27ec\u27ed\u27ee\u27ef\u3008\u3009\u300a\u300b\u300c\u300d\u300e\u300f\u3010\u3011\u3014\u3015';

/**
 * How deep each sign of a paragraph stands: even from left to right, odd from right to left. The list is as
 * long as the text in signs, and not in the units of a string. Undefined for a sign that the rules take out.
 */
export function levelsOf(
  letters: readonly string[],
  direction: Direction,
): readonly (number | undefined)[] {
  const original = letters.map(kindOf);
  const base = direction === 'rtl' ? 1 : 0;
  const { levels, kinds, closedBy } = explicit(original, base);
  // What a piece makes of its levels must not change where the next one begins.
  const result = [...levels];
  for (const places of sequencesOf(original, levels, closedBy))
    for (const [at, level] of resolved(letters, places, {
      original,
      kinds,
      levels,
      base,
      closedBy,
    }))
      result[at] = level;
  return result.map((level, at) => (isOut(original[at] ?? 'ON') ? undefined : level));
}

/** The levels of a line of that paragraph: blanks at its end, and before a tab, go with the paragraph (L1). */
export function levelsOfLine(
  letters: readonly string[],
  levels: readonly (number | undefined)[],
  direction: Direction,
  [from, to]: readonly [from: number, to: number],
): readonly (number | undefined)[] {
  const own = levels.slice(from, to);
  let isEnd = true;
  for (let at = own.length - 1; at >= 0; at--) {
    const kind = kindOf(letters[from + at] ?? '');
    if (kind === 'S' || kind === 'B') isEnd = true;
    else if (kind !== 'WS' && !isOut(kind) && !isIsolate(kind) && kind !== 'PDI') isEnd = false;
    if (isEnd && own[at] !== undefined) own[at] = direction === 'rtl' ? 1 : 0;
  }
  return own;
}

/** The pieces of a line, from the left to the right, each with one direction (L2). */
export function inVisualOrder<Piece extends { readonly level: number }>(
  pieces: readonly Piece[],
): Piece[] {
  const order = [...pieces];
  const most = Math.max(0, ...pieces.map(({ level }) => level));
  for (let level = most; level > 0; level--)
    for (let from = 0; from < order.length; from++) {
      let to = from;
      while ((order[to]?.level ?? -1) >= level) to++;
      if (to > from) order.splice(from, to - from, ...order.slice(from, to).reverse());
      from = Math.max(from, to);
    }
  return order;
}

/** Where each isolated piece ends, by where it begins (BD9). */
function endsOf(kinds: readonly Kind[]): ReadonlyMap<number, number> {
  const open: number[] = [];
  const ends = new Map<number, number>();
  for (const [at, kind] of kinds.entries()) {
    if (kind === 'B') open.length = 0;
    else if (isIsolate(kind)) open.push(at);
    else if (kind === 'PDI') {
      const from = open.pop();
      if (from !== undefined) ends.set(from, at);
    }
  }
  return ends;
}

/** The direction of the first letter that has one, outside of isolated pieces (P2, P3). */
function firstDirection(
  kinds: readonly Kind[],
  ends: ReadonlyMap<number, number>,
  from: number,
  to: number,
) {
  for (let at = from; at < to; at++) {
    const kind = kinds[at] ?? 'ON';
    if (isIsolate(kind)) at = ends.get(at) ?? to;
    else if (kind === 'L') return 0;
    else if (kind === 'R' || kind === 'AL') return 1;
  }
  return 0;
}

/** The levels that unseen signs ask for (X1 to X8). */
function explicit(original: readonly Kind[], base: number) {
  const kinds = [...original];
  const closedBy = endsOf(original);
  const levels = original.map(() => base);
  interface Open {
    readonly level: number;
    readonly forced?: 'L' | 'R';
    readonly isIsolate: boolean;
  }
  let stack: Open[] = [{ level: base, isIsolate: false }];
  let [tooDeepIsolates, tooDeep, isolates] = [0, 0, 0];
  const top = () => stack.at(-1) ?? { level: base, isIsolate: false };
  const place = (at: number) => {
    const { level, forced } = top();
    levels[at] = level;
    if (forced) kinds[at] = forced;
  };
  for (const [at, kind] of original.entries()) {
    if (isOpening(kind)) {
      if (isIsolate(kind)) place(at);
      const turns =
        kind === 'FSI'
          ? firstDirection(original, closedBy, at + 1, closedBy.get(at) ?? original.length)
          : OPENING[kind] === 'R'
            ? 1
            : 0;
      const { level } = top();
      const next = level + (level % 2 === turns ? 2 : 1);
      if (!isIsolate(kind)) levels[at] = level;
      if (next <= MOST_DEEP && tooDeepIsolates === 0 && tooDeep === 0) {
        if (isIsolate(kind)) isolates++;
        const isForced = kind === 'LRO' || kind === 'RLO';
        stack.push({
          level: next,
          isIsolate: isIsolate(kind),
          ...(isForced && { forced: turns === 1 ? 'R' : 'L' }),
        });
      } else if (isIsolate(kind)) tooDeepIsolates++;
      else if (tooDeepIsolates === 0) tooDeep++;
    } else if (kind === 'PDI') {
      if (tooDeepIsolates > 0) tooDeepIsolates--;
      else if (isolates > 0) {
        tooDeep = 0;
        while (!top().isIsolate) stack.pop();
        stack.pop();
        isolates--;
      }
      place(at);
    } else if (kind === 'PDF') {
      levels[at] = top().level;
      if (tooDeepIsolates > 0) continue;
      if (tooDeep > 0) tooDeep--;
      else if (!top().isIsolate && stack.length > 1) stack.pop();
    } else if (kind === 'B') {
      stack = [{ level: base, isIsolate: false }];
      [tooDeepIsolates, tooDeep, isolates] = [0, 0, 0];
      levels[at] = base;
    } else if (kind === 'BN') levels[at] = top().level;
    else place(at);
  }
  return { levels, kinds, closedBy };
}

/** Signs that the rules look at together: pieces of one level, joined over what is isolated between them (X10). */
function sequencesOf(
  original: readonly Kind[],
  levels: readonly number[],
  closedBy: ReadonlyMap<number, number>,
): number[][] {
  const runs: number[][] = [];
  for (const [at, kind] of original.entries()) {
    if (isOut(kind)) continue;
    const last = runs.at(-1);
    const before = last?.at(-1);
    if (last && before !== undefined && levels[before] === levels[at]) last.push(at);
    else runs.push([at]);
  }
  const beginning = new Map(runs.map((run) => [run[0], run]));
  const opened = new Set(closedBy.values());
  return runs
    .filter((run) => !opened.has(run[0] ?? -1))
    .map((run) => {
      const all = [...run];
      for (;;) {
        const next = beginning.get(closedBy.get(all.at(-1) ?? -1));
        if (next === undefined) return all;
        all.push(...next);
      }
    });
}

type Strong = 'L' | 'R';
const strongOf = (level: number): Strong => (level % 2 === 1 ? 'R' : 'L');
/** A number counts as from right to left for the signs beside it. */
const strongIn = (kind: Kind | undefined): Strong | undefined =>
  kind === 'L' ? 'L' : kind === 'R' || kind === 'EN' || kind === 'AN' ? 'R' : undefined;

interface Paragraph {
  readonly original: readonly Kind[];
  /** With what unseen signs make of them. */
  readonly kinds: readonly Kind[];
  readonly levels: readonly number[];
  readonly base: number;
  readonly closedBy: ReadonlyMap<number, number>;
}

/** The levels of one sequence, by their places (W1 to I2). */
function resolved(
  letters: readonly string[],
  places: readonly number[],
  { original, kinds: all, levels, base, closedBy }: Paragraph,
): (readonly [at: number, level: number])[] {
  const level = levels[places[0] ?? 0] ?? base;
  const own = strongOf(level);
  const [first = 0, last = 0] = [places[0], places.at(-1)];
  let [before, after] = [first - 1, last + 1];
  while (before >= 0 && isOut(original[before] ?? 'ON')) before--;
  while (after < original.length && isOut(original[after] ?? 'ON')) after++;
  const isOpenToTheEnd = isIsolate(original[last] ?? 'ON') && !closedBy.has(last);
  const start = strongOf(Math.max(level, before < 0 ? base : (levels[before] ?? base)));
  const end = strongOf(
    Math.max(level, after >= original.length || isOpenToTheEnd ? base : (levels[after] ?? base)),
  );
  const kinds = places.map((at) => all[at] ?? 'ON');
  weak(kinds, start);
  brackets(
    places.map((at) => letters[at] ?? ''),
    places.map((at) => original[at] ?? 'ON'),
    kinds,
    { start, own },
  );
  // N1 and N2: signs between letters of one direction go with them, others with the piece.
  for (let from = 0; from < kinds.length; from++) {
    if (!isNeutral(kinds[from])) continue;
    let to = from;
    while (isNeutral(kinds[to])) to++;
    const left = from === 0 ? start : strongIn(kinds[from - 1]);
    const right = to === kinds.length ? end : strongIn(kinds[to]);
    kinds.fill(left === right && left !== undefined ? left : own, from, to);
    from = to;
  }
  // I1 and I2.
  return places.map((at, nth) => {
    const kind = kinds[nth];
    if (level % 2 === 1) return [at, level + (kind === 'R' ? 0 : 1)];
    return [at, level + (kind === 'R' ? 1 : kind === 'L' ? 0 : 2)];
  });
}

/** Numbers and the signs in and beside them (W1 to W7). */
function weak(kinds: Kind[], start: Strong): void {
  for (const [at, kind] of kinds.entries()) {
    if (kind !== 'NSM') continue;
    const before = at === 0 ? start : (kinds[at - 1] ?? 'ON');
    kinds[at] = isIsolate(before) || before === 'PDI' ? 'ON' : before;
  }
  let strong: Kind = start;
  for (const [at, kind] of kinds.entries()) {
    if (kind === 'L' || kind === 'R' || kind === 'AL') strong = kind;
    // A number after an Arabic letter is one of Arabic text, and a dash parts it.
    else if (kind === 'EN' && strong === 'AL') kinds[at] = 'AN';
  }
  for (const [at, kind] of kinds.entries()) if (kind === 'AL') kinds[at] = 'R';
  for (const [at, kind] of kinds.entries()) {
    const [before, after] = [kinds[at - 1], kinds[at + 1]];
    if (before !== after) continue;
    if (before === 'EN' && (kind === 'ES' || kind === 'CS')) kinds[at] = 'EN';
    if (before === 'AN' && kind === 'CS') kinds[at] = 'AN';
  }
  for (let from = 0; from < kinds.length; from++) {
    if (kinds[from] !== 'ET') continue;
    let to = from;
    while (kinds[to] === 'ET') to++;
    if (kinds[from - 1] === 'EN' || kinds[to] === 'EN') kinds.fill('EN', from, to);
    from = to;
  }
  strong = start;
  for (const [at, kind] of kinds.entries()) {
    if (kind === 'ES' || kind === 'ET' || kind === 'CS') kinds[at] = 'ON';
    else if (kind === 'L' || kind === 'R') strong = kind;
    else if (kind === 'EN' && strong === 'L') kinds[at] = 'L';
  }
}

/** Both brackets of a pair go the same way (N0). */
function brackets(
  letters: readonly string[],
  original: readonly Kind[],
  kinds: Kind[],
  { start, own }: { readonly start: Strong; readonly own: Strong },
): void {
  for (const [open, close] of pairsIn(letters, kinds)) {
    const inside = new Set(kinds.slice(open + 1, close).map(strongIn));
    const other = own === 'L' ? 'R' : 'L';
    let found: Strong | undefined;
    if (inside.has(own)) found = own;
    else if (inside.has(other)) {
      const before = kinds
        .slice(0, open)
        .map(strongIn)
        .findLast((one) => one !== undefined);
      found = (before ?? start) === other ? other : own;
    }
    if (found === undefined) continue;
    for (const at of [open, close]) {
      kinds[at] = found;
      for (let next = at + 1; original[next] === 'NSM'; next++) kinds[next] = found;
    }
  }
}

function pairsIn(
  letters: readonly string[],
  kinds: readonly Kind[],
): (readonly [number, number])[] {
  const open: { readonly at: number; readonly closing: number }[] = [];
  const pairs: [number, number][] = [];
  for (const [at, letter] of letters.entries()) {
    if (kinds[at] !== 'ON') continue;
    // Two signs for the same bracket, which Unicode takes for one.
    const place = BRACKETS.indexOf(letter.normalize('NFC'));
    if (place < 0) continue;
    if (place % 2 === 0) {
      if (open.length === MOST_BRACKETS) return [];
      open.push({ at, closing: place + 1 });
      continue;
    }
    const match = open.findLastIndex(({ closing }) => closing === place);
    const opened = open[match];
    if (opened === undefined) continue;
    pairs.push([opened.at, at]);
    open.length = match;
  }
  return pairs.sort(([a], [b]) => a - b);
}
