import { readPages, type Letter, type PageText } from '@pdf-tools/reading';
import type * as mupdf from 'mupdf';
import type { ShareBox } from '../engine.ts';
import { lettersOf } from './letters.ts';

export interface Word {
  readonly text: string;
  /** What is compared: without what only programs see. */
  readonly key: string;
  readonly startsLine: boolean;
  readonly box: ShareBox;
}

/** The words of every page, in reading order. */
export function wordsOf(document: mupdf.Document, onPage: () => void): Word[][] {
  const sizes: (readonly [number, number])[] = [];
  function* letters(): Generator<Letter[]> {
    for (let at = 0; at < document.countPages(); at++) {
      const page = document.loadPage(at);
      try {
        const [x0, y0, x1, y1] = page.getBounds();
        sizes.push([x1 - x0, y1 - y0]);
        yield lettersOf(page);
      } finally {
        page.destroy();
      }
      onPage();
    }
  }
  return readPages(letters()).map((page, at) => flat(page, sizes[at] ?? [1, 1]));
}

const flat = ({ lines }: PageText, [width, height]: readonly [number, number]): Word[] =>
  lines.flatMap(({ cells }) =>
    cells.flat().flatMap(({ text, box }, at) => {
      const key = text.normalize('NFKC').replace(UNSEEN, '');
      if (key === '') return [];
      const [x0, y0, x1, y1] = box;
      const share = {
        x: x0 / width,
        y: y0 / height,
        width: (x1 - x0) / width,
        height: (y1 - y0) / height,
      };
      return [{ text, key, startsLine: at === 0, box: share }];
    }),
  );

/** The sign that only stretches Arabic words, soft hyphens, and marks for the direction. */
const UNSEEN = /[\u0640\u00AD\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;
