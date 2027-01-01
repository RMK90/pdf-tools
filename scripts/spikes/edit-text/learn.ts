import type * as mupdf from 'mupdf';
import { isArabicWord } from './alphabets.ts';
import { Learned, shapesInLine } from './arabic.ts';
import type { Fonts, PageFont } from '../../../packages/pdf-core/src/lines/font.ts';
import { directionOf, eachLetter, walkText } from '../../../packages/pdf-core/src/lines/walk.ts';

/** Which number of each font is which shape of an Arabic letter, as the pages use them. */
export function learnShapes(
  document: mupdf.PDFDocument,
  fonts: Fonts,
  pages: readonly number[],
): Map<PageFont, Map<string, number>> {
  const learned = new Map<PageFont, Learned>();
  for (const at of pages) {
    const letters: {
      font: PageFont;
      code: number;
      letter: string;
      x: number;
      y: number;
      width: number;
      size: number;
    }[] = [];
    walkText(document.findPage(at), {
      fonts,
      onShow(show) {
        const { font, matrix } = show;
        const { scale, turn } = directionOf(show);
        if (font.step === undefined || (turn !== 0 && turn !== 180)) return;
        const size = show.size * Math.hypot(matrix[2], matrix[3]);
        eachLetter(show, (code, _token, _nth, along, advance) => {
          const letter = font.letterOf(code)?.normalize('NFKC');
          if (letter === undefined || !isArabicWord(letter)) return;
          const from = matrix[0] * along + matrix[4];
          letters.push({
            font,
            code,
            letter,
            x: Math.min(from, from + matrix[0] * advance),
            y: matrix[1] * along + matrix[5],
            width: Math.abs(advance * scale),
            size,
          });
        });
      },
    });
    for (const line of Map.groupBy(letters, ({ y }) => Math.round(y * 2)).values())
      for (const { from, shape } of shapesInLine(line)) {
        const own = learned.get(from.font) ?? new Learned();
        own.add(from.code, shape);
        learned.set(from.font, own);
      }
  }
  return new Map(
    [...learned].map(([font, shapes]) => [
      font,
      new Map([...shapes.codes()].filter(([shape, code]) => font.agrees(code, shape.slice(0, -1)))),
    ]),
  );
}
