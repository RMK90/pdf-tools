import type * as mupdf from 'mupdf';
import {
  partsOfRecognised,
  recognisedProblems,
  type ScannedTables,
  type DocumentBlocks,
  type LeftOut,
  type Letter,
  type PageBlocks,
  type RecognisedPage,
  withDots,
} from '@pdf-tools/reading';
import { documentBlocks } from '../blocks/index.ts';
import type { KeepsLayout } from '../blocks/layout.ts';
import type { OnProgress } from '../engine.ts';
import { PagesSeen, seenIn } from './look.ts';
import { checkDocxFile } from './read/check.ts';
import { piecesOn, type PagePieces } from './read/tables.ts';
import type { LeftOutPages, WordFile } from './report.ts';
import { writeDocxFile, type PictureShelf } from './write/write.ts';
import { sumOf } from './write/zip.ts';

/** Reading the pages takes about this share of the work. Writing and checking are the rest. */
const READING = 0.95;

/** What keeps the layout of the pages. Apart, since most builds have the text alone ("more-layout.ts"). */
export interface LayoutKeeper {
  readonly reads: KeepsLayout;
  readonly write: (document: DocumentBlocks, shelf: PictureShelf) => Blob;
}

/**
 * A Word file of a document, opened again and held against the pages before it is handed over
 * (docs/tools/pdf-to-word.md). Each picture leaves the memory as soon as it is drawn. A page that was read
 * from its picture comes with that text, and without the picture (docs/tools/scan-to-word.md). Its tables with
 * drawn lines are found only with "tables", which some builds do not have.
 */
export async function toWord(
  mu: typeof mupdf,
  open: () => mupdf.PDFDocument,
  recognised: readonly RecognisedPage[] = [],
  onProgress: OnProgress = () => undefined,
  layout?: LayoutKeeper,
  tables?: ScannedTables,
): Promise<WordFile> {
  if (recognisedProblems({ languages: ['und'], pages: recognised }).length > 0)
    throw new Error('Not as the contract says');
  // Where nothing was read, the page stays a picture.
  const read = new Map(
    withDots(recognised).flatMap((page) => (page.lines.length === 0 ? [] : [[page.page, page]])),
  );
  const seen = new PagesSeen();
  const texts: string[] = [];
  const pieces: PagePieces[] = [];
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
        const own = read.get(page);
        // Where a text was read from its picture, the places of its letters are not on the page.
        if (own === undefined) pieces[page] = piecesOn(parts);
        texts.push(
          own === undefined
            ? drawnOnce(parts.letters)
                .map(({ text }) => text)
                .join('')
            : own.lines.map(({ words }) => words.map(({ text }) => text).join(' ')).join('\n'),
        );
      },
      recognised: partsOfRecognised([...read.values()], tables),
      ...(layout === undefined ? {} : { layout: layout.reads }),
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
  const file = (layout?.write ?? writeDocxFile)(document, shelf);
  const differs = await checkDocxFile(
    file,
    pages.map(({ page, leftOut }) => ({
      text: texts[page] ?? '',
      leftOut,
      pieces: pieces[page],
    })),
  );
  onProgress(1);
  return {
    outcome: 'done',
    file,
    ...seen.found,
    tables: pages.flatMap(({ page, notes }) => (notes.includes('table-as-text') ? [page] : [])),
    ...leftOutOf(pages),
    differs,
  };
}

function leftOutOf(pages: readonly PageBlocks[]): LeftOutPages {
  const having = (...whys: LeftOut['why'][]) =>
    pages.flatMap(({ page, leftOut }) =>
      leftOut.some(({ why, text }) => whys.includes(why) && /[\p{L}\p{N}]/u.test(text))
        ? [page]
        : [],
    );
  return { headers: having('header', 'footer'), margins: having('margin') };
}

/**
 * Some programs draw a letter twice, a little apart, to make it look bold. For the reader it is one, and
 * so it is for whoever counts after it. Letters without width share a shape with the one before, and are
 * drawn again only together with it.
 */
export function drawnOnce(letters: readonly Letter[]): Letter[] {
  const shapes: { readonly base: Letter; readonly parts: Letter[] }[] = [];
  for (const letter of letters) {
    const last = shapes.at(-1);
    const isPart = letter.right - letter.left <= letter.size * 0.01;
    if (isPart && last !== undefined) last.parts.push(letter);
    else shapes.push({ base: letter, parts: [letter] });
  }
  const seen = new Map<string, Letter[]>();
  return shapes.flatMap(({ base, parts }) => {
    const { turn, size, left, baseline } = base;
    const key = `${parts.map(({ text }) => text).join('')} ${String(turn)}`;
    const same = seen.get(key) ?? [];
    const isTwice = same.some(
      (other) =>
        Math.abs(other.left - left) < size * 0.1 &&
        Math.abs(other.baseline - baseline) < size * 0.35,
    );
    if (isTwice) return [];
    seen.set(key, [...same, base]);
    return parts;
  });
}
