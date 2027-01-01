import type * as mupdf from 'mupdf';
import { plainLetter } from './plain.ts';

/** A letter as the engine reads it, in the units of the page before it is turned. */
export interface SeenLetter {
  readonly letter: string;
  readonly x: number;
  readonly y: number;
}

/** Every letter that the engine reads on a page. It shares nothing with our own reading of the content. */
export function seenLetters(mu: typeof mupdf, page: mupdf.PDFPage): SeenLetter[] {
  const [a, b, c, d, e, f] = mu.Matrix.invert(page.getTransform());
  const letters: SeenLetter[] = [];
  const text = page.toStructuredText('preserve-whitespace,ignore-actualtext,clip=no');
  try {
    text.walk({
      onChar(letter, [x, y]) {
        letters.push({
          letter: plainLetter(letter),
          x: a * x + c * y + e,
          y: b * x + d * y + f,
        });
      },
    });
  } finally {
    text.destroy();
  }
  return letters;
}
