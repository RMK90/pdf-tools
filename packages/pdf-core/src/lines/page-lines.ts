import type * as mupdf from 'mupdf';
import type { Fonts } from './font.ts';
import { isSideBySide, plainLetter } from './plain.ts';
import { glyphsOf, walkText, type Glyph, type Shape } from './walk.ts';

/** A letter of a page, along and across the direction of its line, in the units of the page. */
export interface LineLetter {
  readonly glyph: Glyph;
  /** As people type it. Undefined where the file does not say it. */
  readonly letter: string | undefined;
  readonly left: number;
  readonly right: number;
  readonly across: number;
  readonly size: number;
  /** The same letter again at the same place: some programs draw twice what shall look bold. */
  readonly twins: LineLetter[];
}

/** From the first to the last of its letters, by their place in the line. */
export interface LineWord {
  readonly first: number;
  readonly last: number;
  readonly text: string;
}

/** What stands on one line without a wide gap: a cell of a table is a line of its own. */
export interface PageLine {
  /** From the left to the right, also spaces. The first and the last one can be seen. */
  readonly letters: readonly LineLetter[];
  readonly words: readonly LineWord[];
  readonly text: string;
  readonly left: number;
  readonly right: number;
  readonly across: number;
  readonly size: number;
  /** In degrees, against the clock, on the page before it is turned. */
  readonly turn: number;
  /** Why it cannot be changed. */
  readonly why?: 'font' | 'script' | 'turned';
}

/** Shares of the size of the letters. */
const [WORD_GAP, LINE_GAP, SAME_LINE, TWICE] = [0.17, 1.9, 0.25, 0.12];
/** A raised or lowered sign is this much smaller than its line at least, and this near to it. */
const [SMALLER, BESIDE, HIGHEST, LOWEST] = [0.9, 0.35, 0.75, 0.4];

/** The lines of a page from the top down, and the rules and areas that it paints. */
export function linesOf(
  page: mupdf.PDFObject,
  fonts: Fonts,
): { readonly lines: PageLine[]; readonly shapes: Shape[] } {
  const byTurn = new Map<number, LineLetter[]>();
  const near = new Map<string, LineLetter[]>();
  const shapes: Shape[] = [];
  walkText(page, {
    fonts,
    onShape: (shape) => shapes.push(shape),
    onShow(show) {
      const { font, mode, matrix } = show;
      if (font.step === undefined || mode === 3 || mode === 7) return;
      const [a, b, c, d] = matrix;
      const scale = Math.hypot(a, b);
      if (scale === 0) return;
      const [ux, uy] = [a / scale, b / scale];
      const angle = Math.round((Math.atan2(b, a) * 180) / Math.PI);
      const turn = angle === -180 ? 180 : angle;
      const size = Math.abs(show.size) * Math.hypot(c, d);
      for (const glyph of glyphsOf(show)) {
        const [along, across] = [glyph.x * ux + glyph.y * uy, -glyph.x * uy + glyph.y * ux];
        const letter = font.letterOf(glyph.code);
        const own: LineLetter = {
          glyph,
          letter: letter === undefined ? undefined : plainLetter(letter),
          left: along,
          right: along + glyph.advance * scale,
          across,
          size,
          twins: [],
        };
        const place = (x: number, y: number) =>
          `${String(turn)} ${String(Math.round(across / 4) + y)} ${String(Math.round(along / 4) + x)}`;
        const first = AROUND.flatMap(([x, y]) => near.get(place(x, y)) ?? []).find(
          (other) =>
            other.glyph.code === glyph.code &&
            other.glyph.show.font === font &&
            Math.hypot(other.left - own.left, other.across - own.across) < size * TWICE,
        );
        if (first !== undefined) {
          first.twins.push(own);
          continue;
        }
        listAt(near, place(0, 0)).push(own);
        listAt(byTurn, turn).push(own);
      }
    },
  });
  const lines = [...byTurn].flatMap(([turn, letters]) =>
    withRaised(rowsIn(letters)).flatMap((row) =>
      piecesOf(row).map((piece) => lineFrom(piece, turn)),
    ),
  );
  return { lines, shapes };
}
const AROUND = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [x, y] as const));

function listAt<Key, Item>(lists: Map<Key, Item[]>, key: Key): Item[] {
  const known = lists.get(key);
  if (known !== undefined) return known;
  const list: Item[] = [];
  lists.set(key, list);
  return list;
}

export const isBlank = ({ letter, glyph }: LineLetter): boolean =>
  letter === undefined ? !glyph.show.font.isDrawn(glyph.code) : letter.trim() === '';

/** Some programs make bold letters of the usual ones: with an edge around each, or by drawing them twice. */
const isBold = ({ glyph, twins }: LineLetter) =>
  glyph.show.font.isBold || glyph.show.mode === 2 || twins.length > 0;

/** What most of these letters are. */
export function lookOfLetters(letters: readonly LineLetter[]): {
  readonly isBold?: true;
  readonly isItalic?: true;
} {
  const inks = letters.filter((one) => !isBlank(one));
  const are = (is: (one: LineLetter) => boolean) => inks.filter(is).length * 2 > inks.length;
  return {
    ...(are(isBold) ? { isBold: true } : {}),
    ...(are(({ glyph }) => glyph.show.font.isItalic) ? { isItalic: true } : {}),
  };
}

/** Letters at one height, from the left, until a wide gap. */
function rowsIn(letters: readonly LineLetter[]): LineLetter[][] {
  const heights: LineLetter[][] = [];
  for (const letter of letters.toSorted((a, b) => b.across - a.across)) {
    const row = heights.at(-1);
    const first = row?.[0];
    if (first === undefined || first.across - letter.across > first.size * SAME_LINE)
      heights.push([letter]);
    else row?.push(letter);
  }
  return heights.flatMap((row) => {
    const rows: LineLetter[][] = [];
    let end = -Infinity;
    for (const letter of row.toSorted((a, b) => a.left - b.left)) {
      if (isBlank(letter)) {
        rows.at(-1)?.push(letter);
        continue;
      }
      if (letter.left - end > letter.size * LINE_GAP) rows.push([]);
      rows.at(-1)?.push(letter);
      end = Math.max(end, letter.right);
    }
    return rows;
  });
}

const sizeOf = (row: readonly LineLetter[]) =>
  Math.max(...row.filter((one) => !isBlank(one)).map(({ size }) => size));

/** Puts the 2 of "m²" and the number of a note to the letters that they stand beside. */
function withRaised(rows: readonly LineLetter[][]): LineLetter[][] {
  const sized = rows.map((letters) => ({ letters, size: sizeOf(letters) }));
  const isGone = new Set<LineLetter[]>();
  for (const small of sized.toSorted((a, b) => a.size - b.size)) {
    const [first] = small.letters;
    if (first === undefined) continue;
    const isBesideOf = ({ letters, size }: (typeof sized)[number]) => {
      const by = first.across - (letters[0]?.across ?? 0);
      if (isGone.has(letters) || small.size >= size * SMALLER) return false;
      if (by > size * HIGHEST || by < -size * LOWEST) return false;
      return letters.some(
        (one) =>
          !isBlank(one) &&
          first.left > one.left &&
          first.left - one.right < size * BESIDE &&
          first.left - one.right > -size * BESIDE,
      );
    };
    // A number between two lines belongs to the nearer one.
    const far = ({ letters }: (typeof sized)[number]) =>
      Math.abs((letters[0]?.across ?? 0) - first.across);
    const [large] = sized.filter(isBesideOf).sort((a, b) => far(a) - far(b));
    if (large === undefined) continue;
    large.letters.push(...small.letters);
    large.letters.sort((a, b) => a.left - b.left);
    isGone.add(small.letters);
  }
  return rows.filter((row) => !isGone.has(row));
}

const LEADER = /^[._\u00B7\u2027\u2026]$/u;
const LEAST_LEADERS = 4;
/** What stands before a point of a list. Fonts of signs have no letters for them. */
const BULLET =
  /^[\u2022\u2023\u25A0-\u25FF\u2043\u2219\u27A2\u2714\u2713\uE000-\uF8FF*\u00B7\u2013-]$/u;

/** Without rows of dots, which lead to a page number or wait to be filled in, and signs before a point. */
function piecesOf(row: readonly LineLetter[]): LineLetter[][] {
  const isLeader = new Set<LineLetter>();
  let run: LineLetter[] = [];
  const close = () => {
    if (run.length >= LEAST_LEADERS) for (const one of run) isLeader.add(one);
    run = [];
  };
  for (const letter of row) {
    if (isBlank(letter)) continue;
    if (!LEADER.test(letter.letter ?? '') || run.some((one) => one.letter !== letter.letter))
      close();
    if (LEADER.test(letter.letter ?? '')) run.push(letter);
  }
  close();
  const pieces: LineLetter[][] = [[]];
  for (const letter of row) {
    if (!isLeader.has(letter)) pieces.at(-1)?.push(letter);
    else if (pieces.at(-1)?.length !== 0) pieces.push([]);
  }
  return pieces
    .map(withoutBullet)
    .map(trimmed)
    .filter((piece) => piece.length > 0);
}

function trimmed(piece: readonly LineLetter[]): LineLetter[] {
  const from = piece.findIndex((one) => !isBlank(one));
  return from < 0 ? [] : piece.slice(from, piece.findLastIndex((one) => !isBlank(one)) + 1);
}

function withoutBullet(piece: readonly LineLetter[]): readonly LineLetter[] {
  const own = trimmed(piece);
  const [first, second] = own;
  if (first === undefined || second === undefined) return own;
  const isSign =
    first.letter === undefined
      ? first.glyph.show.font !== second.glyph.show.font
      : BULLET.test(first.letter);
  const isApart = isBlank(second) || second.left - first.right > first.size * WORD_GAP;
  return isSign && isApart ? own.slice(1) : own;
}

function lineFrom(letters: readonly LineLetter[], turn: number): PageLine {
  const groups: number[][] = [];
  let end = -Infinity;
  let isApart = true;
  for (const [at, letter] of letters.entries()) {
    if (isBlank(letter)) {
      isApart = true;
      continue;
    }
    if (isApart || letter.left - end > letter.size * WORD_GAP) groups.push([]);
    groups.at(-1)?.push(at);
    isApart = false;
    end = letter.right;
  }
  const words = groups.map((group): LineWord => ({
    first: group[0] ?? 0,
    last: group.at(-1) ?? 0,
    text: group.map((at) => letters[at]?.letter ?? '\uFFFD').join(''),
  }));
  const inks = letters.filter((one) => !isBlank(one));
  const text = words.map((word) => word.text).join(' ');
  // Most of the letters say how large the line is, and where it stands.
  const most = inks.toSorted((a, b) => a.size - b.size)[Math.floor(inks.length / 2)];
  const why = whyNot(text, inks, turn);
  return {
    letters,
    words,
    text,
    left: Math.min(...inks.map((one) => one.left)),
    right: Math.max(...inks.map((one) => one.right)),
    across: most?.across ?? 0,
    size: most?.size ?? 0,
    turn,
    ...(why === undefined ? {} : { why }),
  };
}

function whyNot(text: string, inks: readonly LineLetter[], turn: number): PageLine['why'] {
  if (/[\uFFFD\uE000-\uF8FF\p{Cc}]/u.test(text)) return 'font';
  if (inks.some(({ glyph }) => glyph.show.marks.hasFarLabel)) return 'font';
  if (!isSideBySide(text)) return 'script';
  const isMirrored = inks.some(({ glyph }) => {
    const [a, b, c, d] = glyph.show.matrix;
    return a * d - b * c <= 0 || glyph.show.size <= 0 || glyph.show.stretch <= 0;
  });
  return turn % 90 !== 0 || isMirrored ? 'turned' : undefined;
}
