import type * as mupdf from 'mupdf';
import { isArabicWord } from './alphabets.ts';
import type { Fonts } from '../../../packages/pdf-core/src/lines/font.ts';
import type { Extent } from './fit.ts';
import { glyphsOf, walkText, type Glyph } from '../../../packages/pdf-core/src/lines/walk.ts';

/** A letter of a page, along and across the direction of its line, in points. */
export interface PageLetter {
  readonly glyph: Glyph;
  /** Undefined where the file does not say it. */
  readonly letter: string | undefined;
  readonly left: number;
  readonly right: number;
  readonly across: number;
  readonly size: number;
  readonly turn: number;
}

export interface PageWord extends Extent {
  readonly text: string;
  /** From the left to the right. */
  readonly letters: readonly PageLetter[];
  readonly line: PageLine;
  /** Its place in the line, in the order in which the line is read. */
  readonly nth: number;
}

/** What stands on one line without a wide gap: a cell of a table is a line of its own. */
export interface PageLine extends Extent {
  readonly words: PageWord[];
  /** Also the spaces. */
  readonly letters: readonly PageLetter[];
  readonly across: number;
  readonly size: number;
  readonly turn: number;
  /** Read from the right. Places are counted from there then: "from" is the right end, below zero. */
  readonly isRtl: boolean;
  /** The first drawing of a text is 0, and the second one, which some programs add to make it bold, 1. */
  readonly layer: number;
}

/** Shares of the size. */
const [WORD_GAP, JOINED_GAP, LINE_GAP, SAME_LINE, TWICE] = [0.17, 0.09, 1.9, 0.25, 0.12];

export function linesOf(page: mupdf.PDFObject, fonts: Fonts): PageLine[] {
  const layers: PageLetter[][] = [];
  const near = new Map<string, PageLetter[]>();
  walkText(page, {
    fonts,
    onShow(show) {
      const { font, mode, matrix } = show;
      if (font.step === undefined || mode === 3 || mode === 7) return;
      const [a, b, c, d] = matrix;
      const scale = Math.hypot(a, b);
      if (scale === 0) return;
      const [ux, uy] = [a / scale, b / scale];
      const turn = Math.round((Math.atan2(b, a) * 180) / Math.PI);
      const size = show.size * Math.hypot(c, d);
      for (const glyph of glyphsOf(show)) {
        const [along, across] = [glyph.x * ux + glyph.y * uy, -glyph.x * uy + glyph.y * ux];
        const own: PageLetter = {
          glyph,
          letter: font.letterOf(glyph.code)?.normalize('NFKC'),
          left: along,
          right: along + glyph.advance * scale,
          across,
          size,
          turn,
        };
        const key = `${String(turn)} ${String(Math.round(across / 4))} ${String(Math.round(along / 4))}`;
        const isTwin = (other: PageLetter) =>
          other.glyph.code === glyph.code &&
          other.glyph.show.font === font &&
          Math.hypot(other.left - own.left, other.across - own.across) < size * TWICE;
        let layer = 0;
        for (const [x, y] of AROUND) {
          const place = `${String(turn)} ${String(Math.round(across / 4) + y)} ${String(Math.round(along / 4) + x)}`;
          layer += near.get(place)?.filter(isTwin).length ?? 0;
        }
        near.set(key, [...(near.get(key) ?? []), own]);
        (layers[layer] ??= []).push(own);
      }
    },
  });
  return layers.flatMap((letters, layer) => linesIn(letters, layer));
}
const AROUND = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [x, y] as const));

const isBlank = ({ letter, glyph }: PageLetter) =>
  letter === undefined ? !glyph.show.font.isDrawn(glyph.code) : letter.trim() === '';

function linesIn(letters: readonly PageLetter[], layer: number): PageLine[] {
  const rows: PageLetter[][] = [];
  for (const own of Map.groupBy(letters, ({ turn }) => turn).values()) {
    let row: PageLetter[] = [];
    for (const letter of own.toSorted((a, b) => a.across - b.across)) {
      const first = row[0];
      if (first === undefined || letter.across - first.across > first.size * SAME_LINE) {
        row = [];
        rows.push(row);
      }
      row.push(letter);
    }
  }
  return rows.flatMap((row) => {
    const lines: PageLetter[][] = [];
    let end = -Infinity;
    for (const letter of row.toSorted((a, b) => a.left - b.left)) {
      if (isBlank(letter)) {
        lines.at(-1)?.push(letter);
        continue;
      }
      if (letter.left - end > letter.size * LINE_GAP) lines.push([]);
      lines.at(-1)?.push(letter);
      end = Math.max(end, letter.right);
    }
    return lines.map((own) => lineFrom(own, layer));
  });
}

function lineFrom(letters: readonly PageLetter[], layer: number): PageLine {
  const inks = letters.filter((letter) => !isBlank(letter));
  const count = (which: (letter: string) => boolean) =>
    inks.filter(({ letter }) => letter !== undefined && which(letter)).length;
  const isRtl = count(isArabicWord) > count((letter) => /\p{Script=Latin}/u.test(letter));
  const groups: PageLetter[][] = [];
  let end = Infinity;
  for (const letter of letters) {
    if (isBlank(letter)) {
      end = -Infinity;
      continue;
    }
    const before = groups.at(-1)?.at(-1);
    const isArabic = isArabicWord(letter.letter ?? '') && isArabicWord(before?.letter ?? '');
    const gap = letter.size * (isArabic ? JOINED_GAP : WORD_GAP);
    if (before === undefined || end === -Infinity || letter.left - end > gap) groups.push([]);
    groups.at(-1)?.push(letter);
    end = letter.right;
  }
  const [left, right] = [
    Math.min(...inks.map((one) => one.left)),
    Math.max(...inks.map((one) => one.right)),
  ];
  const extent = (from: number, to: number): Extent =>
    isRtl ? { from: -to, to: -from } : { from, to };
  const words: PageWord[] = [];
  const line: PageLine = {
    words,
    letters,
    ...extent(left, right),
    across: inks[0]?.across ?? 0,
    size: Math.max(...inks.map(({ size }) => size)),
    turn: inks[0]?.turn ?? 0,
    isRtl,
    layer,
  };
  for (const [nth, own] of (isRtl ? groups.toReversed() : groups).entries()) {
    const texts = own.map(({ letter }) => letter ?? '\uFFFD');
    const isArabic = texts.some(isArabicWord);
    words.push({
      text: (isArabic ? texts.toReversed() : texts).join(''),
      letters: own,
      line,
      nth,
      ...extent(own[0]?.left ?? 0, Math.max(...own.map((one) => one.right))),
    });
  }
  return line;
}

/** Lines above and below that share some of its width, the two nearest on each side. */
export function neighboursOf(line: PageLine, lines: readonly PageLine[]): Extent[] {
  const near = lines.filter(
    (other) =>
      other !== line &&
      other.layer === line.layer &&
      other.turn === line.turn &&
      other.words.length > 0 &&
      Math.abs(other.size - line.size) < line.size * 0.15,
  );
  const places = near.map((other) => ({
    by: other.across - line.across,
    extent: other.isRtl === line.isRtl ? other : { from: -other.to, to: -other.from },
  }));
  return [1, -1].flatMap((side) =>
    places
      .filter(
        ({ by, extent }) =>
          by * side > line.size * 0.5 &&
          by * side < line.size * 3.2 &&
          extent.from < line.to &&
          extent.to > line.from,
      )
      .sort((a, b) => Math.abs(a.by) - Math.abs(b.by))
      .slice(0, 2)
      .map(({ extent: { from, to } }) => ({ from, to })),
  );
}
