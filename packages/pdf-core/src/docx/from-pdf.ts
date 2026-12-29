import type * as mupdf from 'mupdf';
import type { Letter } from '@pdf-tools/reading';
import { documentBlocks } from '../blocks/index.ts';
import type { OnProgress } from '../engine.ts';
import { PagesSeen, seenIn } from './look.ts';
import { checkDocxFile } from './read/check.ts';
import type { WordFile } from './report.ts';
import { writeDocxFile, type PictureShelf } from './write/write.ts';
import { sumOf } from './write/zip.ts';

/** Reading the pages takes about this share of the work. Writing and checking are the rest. */
const READING = 0.95;

/**
 * A Word file of a document, opened again and held against the pages before it is handed over
 * (docs/tools/pdf-to-word.md). Each picture leaves the memory as soon as it is drawn.
 */
export async function toWord(
  mu: typeof mupdf,
  open: () => mupdf.PDFDocument,
  onProgress: OnProgress = () => undefined,
): Promise<WordFile> {
  const seen = new PagesSeen();
  const texts: string[] = [];
  const shelf = new Map<number, NonNullable<ReturnType<PictureShelf['get']>>>();
  let said = 0;
  const document = documentBlocks(
    mu,
    open,
    (share) => {
      // One for each percent: every message costs time.
      const percent = Math.floor(share * READING * 100);
      if (percent > said) onProgress((said = percent) / 100);
    },
    {
      onPage(page, parts) {
        seen.add(page, seenIn(parts));
        texts.push(
          drawnOnce(parts.letters)
            .map(({ text }) => text)
            .join(''),
        );
      },
      putAside(number, bytes) {
        shelf.set(number, {
          file: new Blob([bytes as Uint8Array<ArrayBuffer>]),
          sum: sumOf(bytes),
        });
      },
    },
  );
  const { pages } = document;
  if (seen.readable === 0)
    return { outcome: 'nothing', why: seen.scans.length > 0 ? 'pictures' : 'empty' };
  const file = writeDocxFile(document, shelf);
  const differs = await checkDocxFile(
    file,
    pages.map(({ page, leftOut }) => ({ text: texts[page] ?? '', leftOut })),
  );
  onProgress(1);
  return {
    outcome: 'done',
    file,
    ...seen.found,
    tables: pages.flatMap(({ page, notes }) => (notes.includes('table-as-text') ? [page] : [])),
    differs,
  };
}

/**
 * Some programs draw a letter twice, a little apart, to make it look bold. For the reader it is one, and
 * so it is for whoever counts after it. Letters without width share a shape with the one before.
 */
function drawnOnce(letters: readonly Letter[]): Letter[] {
  const seen = new Map<string, Letter[]>();
  return letters.filter((letter) => {
    const { text, turn, size, left, right, baseline } = letter;
    if (right - left <= size * 0.01) return true;
    const key = `${text} ${String(turn)}`;
    const same = seen.get(key) ?? [];
    const isTwice = same.some(
      (other) =>
        Math.abs(other.left - left) < size * 0.1 &&
        Math.abs(other.baseline - baseline) < size * 0.35,
    );
    if (!isTwice) seen.set(key, [...same, letter]);
    return !isTwice;
  });
}
