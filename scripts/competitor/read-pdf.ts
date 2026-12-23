import * as mupdf from 'mupdf';

/** A letter on the page, with the marks above and below it. */
interface Letter {
  text: string;
  readonly left: number;
  right: number;
}

interface Line {
  readonly top: number;
  readonly bottom: number;
  readonly letters: Letter[];
}

/** What a page does not say, and what is therefore tried in every way. */
interface Guess {
  /** Where a line begins that holds both languages: as given, or by what stands at its ends. */
  readonly start: 'right' | 'left' | 'by-ends';
  /**
   * Whose a mark is: of the letter written before it, or of the nearest one. Fonts place marks at
   * the left edge of their letter or in its middle, so that is a share of the size of the text.
   */
  readonly marks: 'written-before' | number;
}
const GUESSES: readonly Guess[] = (['right', 'left', 'by-ends'] as const).flatMap((start) =>
  (['written-before', 0, 0.25] as const).map((marks) => ({ start, marks })),
);

/**
 * The text of a PDF, put into reading order from the places of its letters. MuPDF alone gives
 * Arabic lines with numbers or English in the wrong order (docs/spikes/S03-mupdf.md), which would
 * count as a mistake of the site. Every guess is read by blocks and straight across the page. Last
 * comes what MuPDF gives, which is right for a hidden text layer in logical order.
 */
export function readPdf(bytes: Uint8Array): readonly string[] {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  try {
    const pages = Array.from({ length: document.countPages() }, (_, index) => {
      const text = document.loadPage(index).toStructuredText('preserve-whitespace');
      return [
        ...GUESSES.flatMap(({ start, marks }) => {
          const blocks = blocksOf(text, marks);
          const read = (lines: readonly Line[]) => inOrder(rowsOf(lines), start);
          return [blocks.map(read).join('\n'), read(blocks.flat())];
        }),
        text.asText(),
      ];
    });
    const readings = (pages[0] ?? []).map((_, reading) =>
      pages.map((page) => page[reading] ?? '').join('\n'),
    );
    return [...new Set(readings)];
  } finally {
    document.destroy();
  }
}

const isMark = (text: string) => /^\p{Mn}+$/u.test(text);
const LAM_ALEF = /^ل[اأإآ]$/;

function blocksOf(text: mupdf.StructuredText, owner: Guess['marks']): Line[][] {
  const blocks: Line[][] = [];
  let marks: { readonly text: string; readonly x: number }[] = [];
  text.walk({
    beginTextBlock() {
      blocks.push([]);
    },
    beginLine([, top, , bottom]) {
      blocks.at(-1)?.push({ top, bottom, letters: [] });
      marks = [];
    },
    onChar(letter, [x], _font, size, quad) {
      const letters = blocks.at(-1)?.at(-1)?.letters;
      if (letters === undefined) return;
      const [left, right] = [Math.min(quad[0], quad[4]), Math.max(quad[2], quad[6])];
      if (isMark(letter)) {
        const last = letters.at(-1);
        if (owner !== 'written-before') {
          const middle = right > left ? (left + right) / 2 : x;
          marks.push({ text: letter, x: middle + owner * size });
        } else if (last !== undefined) last.text += letter;
        return;
      }
      const last = letters.at(-1);
      if (last !== undefined) {
        // One glyph for lam-alef comes as two letters at one place, in either order.
        const isInside = Math.max(left, last.left) + 0.1 * size < Math.min(right, last.right);
        const both = [last.text + letter, letter + last.text].find((pair) =>
          LAM_ALEF.test(pair.replace(/\p{Mn}/gu, '')),
        );
        if (isInside && both !== undefined) {
          last.text = both;
          return;
        }
        // Letters of an English word stay together, since those of "fi" can overlap as well.
        const isNext = Math.abs(left - last.right) < 0.3 * size && left > last.left;
        if (kindOf(letter) === 'latin' && kindOf(last.text) === 'latin' && isNext) {
          last.text += letter;
          last.right = Math.max(last.right, right);
          return;
        }
      }
      letters.push({ text: letter, left, right });
    },
    endLine() {
      const letters = blocks.at(-1)?.at(-1)?.letters ?? [];
      for (const { text: mark, x } of marks) {
        const distance = ({ left, right }: Letter) => Math.max(left - x, x - right, 0);
        const carriers = letters.filter((letter) => letter.text.trim() !== '');
        const [nearest] = carriers.sort((one, other) => distance(one) - distance(other));
        if (nearest !== undefined) nearest.text += mark;
      }
    },
  });
  return blocks;
}

/** Puts the pieces of a line together that stand beside each other. */
function rowsOf(lines: readonly Line[]): Line[] {
  const rows: Line[] = [];
  for (const line of [...lines].sort((one, other) => one.top - other.top)) {
    const row = rows.find(({ top, bottom }) => {
      const shared = Math.min(bottom, line.bottom) - Math.max(top, line.top);
      return shared > 0.5 * Math.min(bottom - top, line.bottom - line.top);
    });
    if (row === undefined) rows.push({ ...line, letters: [...line.letters] });
    else row.letters.push(...line.letters);
  }
  return rows;
}

const kindOf = (text: string): 'arabic' | 'latin' | 'digit' | 'other' => {
  if (/^[0-9\u0660-\u0669\u06f0-\u06f9]/.test(text)) return 'digit';
  if (/^\p{Script=Arabic}/u.test(text) && /^\p{L}/u.test(text)) return 'arabic';
  return /^\p{L}/u.test(text) ? 'latin' : 'other';
};

const inOrder = (rows: readonly Line[], start: Guess['start']): string =>
  rows.map(({ letters }) => lineInOrder(withSpaces(letters), start)).join('\n');

/** From left to right, with a space where there is a gap. */
function withSpaces(letters: readonly Letter[]): string[] {
  const sorted = [...letters].sort((one, other) => one.left - other.left);
  return sorted.flatMap(({ text, left, right }, index) => {
    const before = sorted[index - 1];
    const isGap = before !== undefined && left - before.right > Math.max(2, (right - left) * 0.5);
    return isGap ? [' ', text] : [text];
  });
}

/** Turns a line from the order on the page into the order in which it is read and typed. */
function lineInOrder(letters: readonly string[], start: Guess['start']): string {
  const strong = letters.map(kindOf).filter((kind) => kind === 'arabic' || kind === 'latin');
  if (!strong.includes('arabic')) return letters.join('');
  const isArabic =
    !strong.includes('latin') ||
    start === 'right' ||
    (start === 'by-ends' && strong[0] === 'arabic' && strong.at(-1) === 'arabic');
  const parts = partsOf(letters);
  if (isArabic) return parts.reverse().join('');
  // In an English line, only the Arabic parts are turned, with what is between them.
  const arabic = parts.map((part) => kindOf(part) === 'arabic');
  const lines: string[] = [];
  for (let at = 0; at < parts.length; at++) {
    if (arabic[at] !== true) {
      lines.push(parts[at] ?? '');
      continue;
    }
    let end = at;
    for (let next = at; next < parts.length && kindOf(parts[next] ?? '') !== 'latin'; next++) {
      if (arabic[next] === true) end = next;
    }
    lines.push(...parts.slice(at, end + 1).reverse());
    at = end;
  }
  return lines.join('');
}

/** What keeps its order in an Arabic line: numbers, and English from its first letter on. */
function partsOf(letters: readonly string[]): string[] {
  const parts: string[] = [];
  let at = 0;
  while (at < letters.length) {
    const kind = kindOf(letters[at] ?? '');
    let end = at;
    if (kind === 'latin' || kind === 'digit') {
      for (let next = at + 1; next < letters.length; next++) {
        const other = letters[next] ?? '';
        const joins =
          kind === 'latin' ? kindOf(other) !== 'arabic' : /^[\d\u0660-\u0669.,:/٫٬]/.test(other);
        if (!joins) break;
        if (kindOf(other) === 'digit' || (kind === 'latin' && kindOf(other) === 'latin'))
          end = next;
      }
    }
    parts.push(letters.slice(at, end + 1).join(''));
    at = end + 1;
  }
  return parts;
}
