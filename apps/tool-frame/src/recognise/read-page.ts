import { UNREAD_LIMIT, type RecognisedPage } from '@pdf-tools/reading';
import { recognisedPage, typedText } from './page.ts';
import { evenLight, greyOf, type Drawn, type Grey } from './picture.ts';
import type { RawLine, Tesseract } from './tesseract.ts';
import { unreadShare } from './unread.ts';

export interface PageToRead {
  /** Counted from 0. */
  readonly page: number;
  /** In points, as the page shows. */
  readonly size: readonly [width: number, height: number];
  readonly drawn: Drawn;
}

interface Attempt {
  readonly slant: number;
  readonly lines: readonly RawLine[];
  readonly unread: number;
}

/**
 * Reads one page as it was drawn. Every page is straightened. Where much print was left out, it is read
 * once more with even light, and the attempt that left out less counts (docs/tools/recognition.md).
 */
export function readPage(
  engine: Tesseract,
  { page, size, drawn }: PageToRead,
  language: string,
): RecognisedPage {
  const { width, height } = drawn;
  const dpi = (width / size[0]) * 72;
  const grey = greyOf(drawn);
  const even = evenLight(grey, dpi);
  const attempt = (picture: Grey): Attempt => {
    const { slant, lines } = engine.read(picture, dpi);
    const boxes = lines
      .flatMap(({ words }) => words.filter(({ text }) => typedText(text) !== ''))
      .map(({ bbox }) => [bbox.x0, bbox.y0, bbox.x1, bbox.y1] as const);
    return { slant, lines, unread: unreadShare(even, { dpi, slant, boxes }) };
  };
  const first = attempt(grey);
  const second = first.unread > UNREAD_LIMIT ? attempt(even) : first;
  const best = second.unread < first.unread ? second : first;
  return recognisedPage(best.lines, {
    page,
    size,
    picture: { width, height },
    slant: best.slant,
    unread: best.unread,
    language,
  });
}
