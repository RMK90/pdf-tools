import type { Box, Letter, PageParts } from '@pdf-tools/reading';
import { plain } from './plain.ts';
import { tokensOf } from './tags.ts';

/**
 * Counts the rows and cells of the tables in a finished file against the page itself, by the places of its
 * letters and by its lines. This shares no code with what finds tables (docs/tools/docx.md, "The check").
 */

/** A table as the finished file has it. */
export interface ReadTable {
  readonly cells: readonly TableCell[];
}
export interface TableCell {
  readonly row: number;
  readonly column: number;
  readonly rowSpan: number;
  readonly text: string;
  /** It holds an item of a list, and its text lacks the number that the page has before it. */
  readonly hasItem?: boolean;
}

/** Letters of a page that stand together, with room around them, as the page is seen. */
interface Piece {
  readonly words: readonly string[];
  /** The same with "1 234" as one word, as a sheet shows it. */
  readonly thousands: readonly string[];
  /** Without raised and lowered marks, which can be a line of their own in the file. */
  readonly bare: readonly string[];
  /** Its letters and digits, without spaces, from the left and from the right. */
  readonly signs: readonly [string, string];
  readonly isFigure: boolean;
  /** In letters. */
  readonly length: number;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly size: number;
  /** It runs as most of the page does. */
  readonly isLevel: boolean;
}

/** What the check of tables needs of a page. */
export interface PagePieces {
  readonly pieces: readonly Piece[];
  /** Those across the page. */
  readonly lines: readonly Box[];
}

export interface TableFaults {
  /** Rows of the page that stand in a table or right beside it, and in no cell. */
  readonly lostRows: number;
  /** Texts inside a table that are in no cell. */
  readonly lostCells: number;
  /** Rows of the file that are two on the page, with a line between them. */
  readonly joinedRows: number;
}

/** Shares of the size of the letters. */
const SAME_LINE = 0.35;
const APART = 1;
const MARK = 0.8;
const WORD = 0.12;
const ALIGNED = 0.7;

export function piecesOn({
  letters,
  rules,
}: Pick<PageParts, 'rules'> & { readonly letters: readonly Letter[] }): PagePieces {
  const turns = Map.groupBy(
    letters.filter(({ text }) => text.trim() !== ''),
    ({ turn }) => turn,
  );
  const [level = 0] = [...turns].sort(([, a], [, b]) => b.length - a.length)[0] ?? [];
  const pieces: Piece[] = [];
  for (const [turn, own] of turns) {
    let line: Letter[] = [];
    const end = () => {
      let part: typeof line = [];
      const close = () => {
        if (part.length > 0) pieces.push(pieceOf(part, turn - level));
        part = [];
      };
      for (const letter of line.sort((a, b) => a.left - b.left)) {
        const last = part.at(-1);
        if (last !== undefined && letter.left - last.right > last.size * APART) close();
        part.push(letter);
      }
      close();
      line = [];
    };
    for (const letter of onTheirLines(own)) {
      const [first] = line;
      if (first !== undefined && letter.baseline - first.baseline > first.size * SAME_LINE) end();
      line.push(letter);
    }
    end();
  }
  const lines = rules
    .map((rule) => rotated(rule, -level))
    .filter(([left, top, right, bottom]) => right - left > bottom - top);
  return { pieces, lines };
}

/** A number of a note has so many digits at most. */
const MARKS = 4;

/** By their lines. A mark that is raised or lowered beside a letter stands on the line of that letter. */
function onTheirLines(letters: readonly Letter[]): Letter[] {
  const sorted = letters.toSorted((a, b) => a.baseline - b.baseline);
  /** The letter that a mark, or the mark before it, stands beside. */
  const hosts = new Map<Letter, Letter>();
  const hostOf = (letter: Letter, at: number): Letter | undefined => {
    let [nearest, away] = [undefined as Letter | undefined, Infinity];
    for (const step of [-1, 1])
      for (let next = at + step; ; next += step) {
        const other = sorted[next];
        if (other === undefined || Math.abs(other.baseline - letter.baseline) > letter.size) break;
        const host = hosts.get(other) ?? other;
        const gap = Math.max(other.left - letter.right, letter.left - other.right);
        const down = Math.abs(other.baseline - letter.baseline);
        if (letter.size < host.size * MARK && gap < letter.size * 0.5 && down < away)
          [nearest, away] = [host, down];
      }
    return nearest;
  };
  for (let time = 0; time < MARKS; time++)
    for (const [at, letter] of sorted.entries()) {
      const host = hosts.has(letter) ? undefined : hostOf(letter, at);
      if (host !== undefined) hosts.set(letter, host);
    }
  return sorted
    .map((letter) => ({ ...letter, baseline: (hosts.get(letter) ?? letter).baseline }))
    .sort((a, b) => a.baseline - b.baseline);
}

function textFrom(letters: readonly Letter[]): string {
  let [text, right] = ['', -Infinity];
  for (const letter of letters) {
    if (letter.left - right > letter.size * WORD) text += ' ';
    text += letter.text;
    right = Math.max(right, letter.right);
  }
  return text;
}

function pieceOf(letters: readonly Letter[], turn: number): Piece {
  const text = textFrom(letters);
  const size = Math.max(...letters.map((letter) => letter.size));
  const edge = (side: 'left' | 'top' | 'right' | 'bottom', of: (...all: number[]) => number) =>
    of(...letters.map((letter) => letter[side]));
  const box = rotated(
    [
      edge('left', Math.min),
      edge('top', Math.min),
      edge('right', Math.max),
      edge('bottom', Math.max),
    ],
    turn,
  );
  return {
    words: wordsIn(text),
    thousands: wordsIn(western(text).replace(THOUSANDS, (own) => own.replaceAll(' ', ''))),
    bare: wordsIn(textFrom(letters.filter((letter) => letter.size >= size * MARK))),
    signs: [
      together(letters.map((letter) => letter.text).join('')),
      together(
        letters
          .map((letter) => letter.text)
          .reverse()
          .join(''),
      ),
    ],
    isFigure: isFigure(text),
    length: letters.length,
    ...{ left: box[0], top: box[1], right: box[2], bottom: box[3] },
    size: letters[0]?.size ?? 0,
    isLevel: turn === 0,
  };
}

function rotated([left, top, right, bottom]: Box, degrees: number): Box {
  if (degrees === 0) return [left, top, right, bottom];
  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const corners = [
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom],
  ].map(([x = 0, y = 0]) => [x * cos - y * sin, x * sin + y * cos] as const);
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** A number with room between its thousands: "12 345", not the "6 123" of "4.6 123". */
const THOUSANDS = /(?<![\p{L}\p{N}.,٫٬‚])\d{1,3}(?: \d{3})+(?!\p{N})/gu;

const western = (text: string) =>
  text.replace(/[٠-٩]/g, (digit) => String((digit.codePointAt(0) ?? 0) & 0xf));

/**
 * The letters of each word in one order, whatever way they are read. Digits are read from the left in every
 * language. Signs are left out, since an Arabic line has them on the other side.
 */
const wordsIn = (text: string): string[] =>
  western(plain(text))
    .split(/\s+/)
    // "2022-2023" is "2023-2022" from the left in an Arabic line.
    .flatMap((word) => (/\p{L}/u.test(word) ? [word] : word.split(/[-–—−/]/u)))
    .map((word) => {
      const signs = word.match(/[\p{L}\p{N}]/gu) ?? [];
      return (/\p{L}/u.test(word) ? signs.sort() : signs).join('');
    })
    .filter((word) => word !== '');

/** "Sub" and "District" of "Sub-District", which can stand in two lines of the page. */
const partsOfWords = (text: string): string[] =>
  plain(text)
    .split(/\s+/)
    .filter((word) => /\p{L}[-\u2010]\p{L}/u.test(word))
    .flatMap((word) => wordsIn(word.replace(/[-\u2010]/gu, ' ')));

const inOneOrder = (signs: string): string => Array.from(signs).sort().join('');

/** In words: a longer text is known by its words. */
const PHRASE = 5;

/** The letters of words that stand beside each other, since a page may have no room between them. */
function phrasesIn(text: string): string[] {
  const words = plain(text).split(/\s+/);
  return words.flatMap((_, from) =>
    Array.from({ length: PHRASE }, (__, more) =>
      inOneOrder(together(words.slice(from, from + more + 1).join(''))),
    ),
  );
}

/** So many signs tell a text from others. */
const ENOUGH = 4;

const together = (text: string): string => western(plain(text)).replace(/[^\p{L}\p{N}]/gu, '');

const isFigure = (text: string): boolean =>
  /\p{N}/u.test(text) && (text.match(/\p{L}/gu) ?? []).length < 3;

const middleX = ({ left, right }: Piece) => (left + right) / 2;
const middleY = ({ top, bottom }: Piece) => (top + bottom) / 2;
const medianOf = (all: readonly number[]) =>
  all.toSorted((a, b) => a - b)[Math.floor(all.length / 2)];

/** Where a table stands, by its texts that the page has as often as the table. */
interface Placed {
  readonly table: ReadTable;
  readonly box: Box;
  /** The texts of which it is known in which cell they are. */
  readonly known: readonly Known[];
}

const keyOf = (words: readonly string[]) => words.toSorted().join(' ');

type Known = readonly [cell: TableCell, piece: Piece];

/**
 * Leaves out what cannot be in its cell, since a row that is further down in the table stands higher on the
 * page, or a column on another side: the same number stands in another table, or two texts were taken as one.
 */
function inOrder(known: readonly Known[]): Known[] {
  /** More than nothing where the later column stands further to the right. */
  const toRight = ([a, one]: Known, [b, other]: Known) =>
    Math.abs(middleX(one) - middleX(other)) > one.size
      ? (a.column - b.column) * (middleX(one) - middleX(other))
      : 0;
  let way = 0;
  for (const [at, own] of known.entries())
    for (const other of known.slice(at + 1)) way += Math.sign(toRight(own, other));
  const isAgainst = (own: Known, other: Known) => {
    const [[a, one], [b, another]] = [own, other];
    const down = middleY(one) - middleY(another);
    return (
      ((a.row - b.row) * down < 0 && Math.abs(down) > one.size) ||
      toRight(own, other) * Math.sign(way) < 0
    );
  };
  const left = new Map(known.map((own) => [own, known.filter((other) => isAgainst(own, other))]));
  for (;;) {
    const [worst, against] = [...left].reduce<[Known | undefined, number]>(
      (most, [own, others]) => (others.length > most[1] ? [own, others.length] : most),
      [undefined, 0],
    );
    if (worst === undefined || against === 0) return [...left.keys()];
    left.delete(worst);
    for (const [own, others] of left)
      if (others.includes(worst))
        left.set(
          own,
          others.filter((other) => other !== worst),
        );
  }
}

function placed(table: ReadTable, pieces: readonly Piece[]): Placed | undefined {
  const cells = Map.groupBy(
    table.cells.filter(({ text, hasItem }) => hasItem !== true && wordsIn(text).length > 0),
    ({ text }) => keyOf(wordsIn(text)),
  );
  const byKey = Map.groupBy(
    pieces.filter(({ words }) => words.length > 0),
    ({ words }) => keyOf(words),
  );
  const found: Known[] = [];
  for (const [key, own] of cells) {
    const there = byKey.get(key) ?? [];
    const [cell, piece] = [own[0], there[0]];
    if (own.length === 1 && there.length === 1 && cell !== undefined && piece !== undefined)
      found.push([cell, piece]);
  }
  const known = inOrder(found);
  const rows = new Set(known.map(([{ row }]) => row));
  const columns = new Set(known.map(([{ column }]) => column));
  if (rows.size < 2 || columns.size < 2) return undefined;
  const all = known.map(([, piece]) => piece);
  return {
    table,
    known,
    box: [
      Math.min(...all.map(({ left }) => left)),
      Math.min(...all.map(({ top }) => top)),
      Math.max(...all.map(({ right }) => right)),
      Math.max(...all.map(({ bottom }) => bottom)),
    ],
  };
}

/**
 * How the tables of one page differ from what stands there. "labels" are the numbers and letters that Word
 * writes before the items of lists, and that no cell has as text.
 */
export function faultsIn(
  tables: readonly ReadTable[],
  page: PagePieces,
  labels: readonly string[] = [],
): TableFaults {
  const { lostRows, lostCells, joinedRows } = faultyPlaces(tables, page, labels);
  return {
    lostRows: lostRows.length,
    lostCells: lostCells.length,
    joinedRows: joinedRows.length,
  };
}

/** The same with the texts, for whoever looks at a page. They quote the document, so no tool says them. */
export function faultyPlaces(
  tables: readonly ReadTable[],
  page: PagePieces,
  labels: readonly string[] = [],
): {
  readonly lostRows: readonly (readonly Piece[])[];
  readonly lostCells: readonly Piece[];
  /** The numbers of the rows. */
  readonly joinedRows: readonly number[];
} {
  const places = tables.flatMap((table) => placed(table, page.pieces) ?? []);
  const phrases = new Set(
    tables.flatMap(({ cells }) => cells.flatMap(({ text }) => phrasesIn(text))),
  );
  const whole = tables
    .map(({ cells }) => cells.map(({ text }) => together(text)).join(' '))
    .join(' ');
  /** What the cells of all tables have, less what was found on the page. */
  const words = new Map<string, number>();
  for (const text of [...tables.flatMap(({ cells }) => cells.map((cell) => cell.text)), ...labels])
    for (const word of [...wordsIn(text), ...partsOfWords(text)])
      words.set(word, (words.get(word) ?? 0) + 1);
  const take = (word: string): boolean => {
    const left = words.get(word) ?? 0;
    if (left > 0) words.set(word, left - 1);
    return left > 0;
  };
  /** The file may have other spaces between its words than the page. */
  const isWithin = ({ signs, isFigure: is, words: own }: Piece) =>
    signs[0].length >= ENOUGH &&
    !(is && own.every((word) => words.has(word))) &&
    (signs.some((text) => whole.includes(text)) || phrases.has(inOneOrder(signs[0])));
  const inside = new Set(
    page.pieces.filter((piece) =>
      places.some(
        ({ box }) =>
          middleX(piece) >= box[0] &&
          middleX(piece) <= box[2] &&
          middleY(piece) >= box[1] &&
          middleY(piece) <= box[3],
      ),
    ),
  );
  const isLost = (piece: Piece) => {
    const own =
      [piece.thousands, piece.words, piece.bare].find((all) =>
        all.every((word) => (words.get(word) ?? 0) > 0),
      ) ?? piece.words;
    const found = own.filter(take).length;
    if (isWithin(piece)) return false;
    return own.length > 0 && (piece.isFigure ? found < own.length : found === 0);
  };
  const lostCells = [...inside].filter(isLost);
  return {
    lostRows: places.flatMap((place) => rowsBeside(place, page.pieces, inside, isLost)),
    lostCells,
    joinedRows: places.flatMap((place) => joinedRows(place, page)),
  };
}

/** So many letters of a text are a sentence, and none of a row. */
const SENTENCE = 45;

/** Rows above and below a table that stand as its own do, and that it does not have. */
function rowsBeside(
  { box, known }: Placed,
  pieces: readonly Piece[],
  inside: ReadonlySet<Piece>,
  isLost: (piece: Piece) => boolean,
): (readonly Piece[])[] {
  const [left, , right] = box;
  const level = pieces.filter(
    (piece) =>
      piece.isLevel && middleX(piece) > left - piece.size && middleX(piece) < right + piece.size,
  );
  const tops = [...new Set(known.map(([{ row }]) => row))]
    .map(
      (row) =>
        medianOf(known.filter(([cell]) => cell.row === row).map(([, one]) => middleY(one))) ?? 0,
    )
    .sort((a, b) => a - b);
  const step = medianOf(tops.slice(1).map((y, at) => y - (tops[at] ?? 0))) ?? 0;
  const figures = Map.groupBy(
    known.filter(([, { isFigure: is }]) => is),
    ([{ column }]) => column,
  );
  const isUnderFigures = (piece: Piece) =>
    [...figures.values()].some((own) =>
      [(one: Piece) => one.left, (one: Piece) => one.right, middleX].some(
        (side) =>
          Math.abs((medianOf(own.map(([, one]) => side(one))) ?? 0) - side(piece)) <
          piece.size * ALIGNED,
      ),
    );
  const lost: (readonly Piece[])[] = [];
  for (const side of [-1, 1]) {
    let edge = side < 0 ? box[1] : box[3];
    for (;;) {
      const next = level
        .filter((piece) => !inside.has(piece) && (middleY(piece) - edge) * side > 0)
        .sort((a, b) => (middleY(a) - middleY(b)) * side)[0];
      if (next === undefined) break;
      const row = level.filter(
        (piece) =>
          Math.abs(middleY(piece) - middleY(next)) < next.size * SAME_LINE && !inside.has(piece),
      );
      const gap = side < 0 ? edge - next.bottom : next.top - edge;
      const isRow =
        gap <= Math.max(step - next.size, next.size * 0.5) &&
        row.length > 1 &&
        row.some((piece) => piece.isFigure && isUnderFigures(piece)) &&
        row.every(({ length }) => length < SENTENCE);
      if (!isRow) break;
      if (row.map(isLost).includes(true)) lost.push(row);
      edge = side < 0 ? next.top : next.bottom;
    }
  }
  return lost;
}

/** In lines of text. */
const BEYOND = 5;

/** Rows of the file through which a line of the page runs, with text above and below it in two cells. */
function joinedRows({ table, box, known }: Placed, { pieces, lines }: PagePieces): number[] {
  // A row that is two on the page is known by none of its texts, so it can be the first or the last.
  const room = Math.max(...known.map(([, { size }]) => size)) * BEYOND;
  const [left, top, right, bottom] = [box[0], box[1] - room, box[2], box[3] + room];
  const across = lines.filter(
    (line) =>
      line[1] > top &&
      line[3] < bottom &&
      Math.min(line[2], right) - Math.max(line[0], left) > (right - left) * 0.8,
  );
  if (across.length === 0) return [];
  const inside = pieces.filter(
    (piece) =>
      piece.words.length > 0 &&
      middleX(piece) >= left &&
      middleX(piece) <= right &&
      middleY(piece) >= top &&
      middleY(piece) <= bottom,
  );
  /** Texts that the page has once, and that no other cell has. */
  const times = Map.groupBy(pieces, ({ words }) => keyOf(words));
  const cells = table.cells.map((cell) => ({ cell, words: wordsIn(cell.text) }));
  const byRow = new Map<number, Map<number, Piece[]>>();
  for (const piece of inside) {
    if (times.get(keyOf(piece.words))?.length !== 1) continue;
    const [own, another] = cells.filter(({ words }) =>
      piece.words.every((word) => words.includes(word)),
    );
    if (own === undefined || another !== undefined || own.cell.rowSpan > 1) continue;
    const { row, column } = own.cell;
    const columns = byRow.get(row) ?? new Map<number, Piece[]>();
    columns.set(column, [...(columns.get(column) ?? []), piece]);
    byRow.set(row, columns);
  }
  const joined: number[] = [];
  for (const [row, columns] of byRow) {
    const isParted = across.some((line) => {
      const y = (line[1] + line[3]) / 2;
      const both = [...columns.values()].filter(
        (own) => own.some((one) => middleY(one) < y) && own.some((one) => middleY(one) > y),
      );
      return both.length > 1;
    });
    if (isParted) joined.push(row);
  }
  return joined;
}

/** The tables of a Word file by the page on which each begins, counted from 0. */
export function tablesInDocument(xml: string): Map<number, ReadTable[]> {
  const pages = new Map<number, ReadTable[]>();
  let page = 0;
  interface Open {
    page: number;
    readonly cells: (TableCell & { rowSpan: number })[];
    row: number;
    column: number;
    span: number;
    goesOn: boolean;
    hasItem: boolean;
    text: string;
  }
  const open: Open[] = [];
  let isText = false;
  for (const token of tokensOf(xml)) {
    const table = open.at(-1);
    if (token.kind === 'text') {
      if (isText) for (const own of open) own.text += token.text;
      continue;
    }
    const { kind, name } = token;
    if (name === 'w:t') isText = kind === 'open';
    if (kind === 'close') {
      if (name === 'w:p' && table !== undefined) table.text += ' ';
      if (name === 'w:tc' && table !== undefined) {
        const above = table.cells.findLast(
          ({ column, row }) => column === table.column && row < table.row,
        );
        if (table.goesOn && above !== undefined) above.rowSpan++;
        else
          table.cells.push({
            ...{ row: table.row, column: table.column, rowSpan: 1 },
            ...{ text: table.text, ...(table.hasItem && { hasItem: true }) },
          });
        table.column += table.span;
      }
      if (name === 'w:tbl' && table !== undefined) {
        open.pop();
        pages.set(table.page, [...(pages.get(table.page) ?? []), { cells: table.cells }]);
      }
      continue;
    }
    const value = token.attributes.get('w:val');
    if (name === 'w:bookmarkStart') {
      const number = /^Page_(\d+)$/.exec(token.attributes.get('w:name') ?? '')?.[1];
      if (number !== undefined) {
        page = Number(number) - 1;
        // A page that begins with a table has its mark in the first cell.
        for (const own of open)
          if (own.cells.length === 0 && own.text.trim() === '') own.page = page;
      }
    }
    if (name === 'w:tbl')
      open.push({
        ...{ page, cells: [], row: -1, column: 0 },
        ...{ span: 1, goesOn: false, hasItem: false, text: '' },
      });
    if (table === undefined) continue;
    if (name === 'w:tr') [table.row, table.column] = [table.row + 1, 0];
    if (name === 'w:tc')
      [table.span, table.goesOn, table.hasItem, table.text] = [1, false, false, ''];
    if (name === 'w:numPr') table.hasItem = true;
    if (name === 'w:gridSpan') table.span = Number(value ?? 1);
    if (name === 'w:vMerge') table.goesOn = value !== 'restart';
    if (name === 'w:tab' || name === 'w:br') for (const own of open) own.text += ' ';
  }
  return pages;
}
