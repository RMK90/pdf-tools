import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { documentBlocks } from '../../../packages/pdf-core/src/blocks/index.ts';
import { keepsLayout } from '../../../packages/pdf-core/src/blocks/layout.ts';
import { drawnOnce as withoutSecond } from '../../../packages/pdf-core/src/text/drawn-twice.ts';
import { planRepair, writeTables } from '../../../packages/pdf-core/src/repair-arabic/plan.ts';
import { writeTable } from '../../../packages/pdf-core/src/repair-arabic/table.ts';
import { lettersOf } from '../../../packages/pdf-core/src/text/letters.ts';
import {
  blocksProblems,
  textOfBlock,
  textOfFurniture,
  type DocumentBlocks,
  type Furniture,
  type Letter,
  type PageBlocks,
} from '../../../packages/reading/src/index.ts';
import { publicFiles, spikeFiles } from './files.ts';

/**
 * The reader of the product on all pages of the public and the made files, and of those with Arabic tables. Keeps what it finds, for the
 * yardstick and "unseen.ts", and says whether it keeps to the contract and whether any letter of a page is
 * neither in a block nor left out by name. It prints numbers alone.
 *
 *   node scripts/spikes/word/reader.ts <folder to keep it in> [part of a name] [--layout]
 *
 * With "--layout" it reads how the pages look, too, and headers and footers count with their pages.
 */
export interface Kept {
  readonly pages: readonly PageBlocks[];
  /** The same pages without the tags, of a file that has some. */
  readonly places?: readonly PageBlocks[];
  readonly problems: readonly string[];
  /** With the layout: the headers and footers, by their number. */
  readonly furniture?: readonly (readonly [number: number, own: Furniture])[];
  /** Letters and digits of each page, how many of them nothing has, and how many are there too often. */
  readonly letters: readonly (readonly [all: number, lost: number, added: number])[];
  readonly pictures: number;
}

const AT_A_TIME = 4;
const open = (file: string) => {
  const document = mupdf.Document.openDocument(readFileSync(file), 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  return document;
};

export function repairInMemory(document: mupdf.PDFDocument): void {
  const { fonts } = planRepair(mupdf, document, () => undefined);
  writeTables(document, fonts, ({ after, size }) => writeTable(after, size));
}

/** The reader writes the Persian letters of an Arabic text as Arabic ones, which is no loss. */
export function countLetters(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  const plain = text
    .normalize('NFKC')
    .replaceAll('ی', 'ي')
    .replaceAll('ى', 'ي')
    .replaceAll('ک', 'ك')
    .replace(/[ھہە]/g, 'ه')
    .replace(/[۰-۹]/g, (digit) => String.fromCodePoint((digit.codePointAt(0) ?? 0) - 0x90));
  for (const letter of plain.match(/[\p{L}\p{N}]/gu) ?? [])
    counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return counts;
}
const missing = (from: ReadonlyMap<string, number>, wanted: ReadonlyMap<string, number>) =>
  [...wanted].reduce((sum, [key, count]) => sum + Math.max(0, count - (from.get(key) ?? 0)), 0);

const textOfPage = (page: PageBlocks, document: DocumentBlocks) => {
  const { sections, leftOut } = page;
  return [
    ...sections.flatMap(({ blocks }) => blocks.map(textOfBlock)),
    ...leftOut.map(({ text }) => text),
    ...textOfFurniture(page, document).map(({ text }) => text),
  ].join('\n');
};

/** Some programs draw a letter twice, a little apart, to make it look bold. For the reader it is one. */
export function drawnOnce(letters: readonly Letter[]): Letter[] {
  const seen = new Map<string, Letter[]>();
  return letters.filter((letter) => {
    const key = `${letter.text} ${String(letter.turn)}`;
    const same = seen.get(key) ?? [];
    // The letters of one shape, such as two of "لله", stand at one place too, without any width.
    const isTwice = same.some(
      ({ left, right, baseline }) =>
        right - left > letter.size * 0.01 &&
        letter.right - letter.left > letter.size * 0.01 &&
        Math.abs(left - letter.left) < letter.size * 0.1 &&
        Math.abs(baseline - letter.baseline) < letter.size * 0.35,
    );
    if (!isTwice) seen.set(key, [...same, letter]);
    return !isTwice;
  });
}

function lettersKept(file: string, read: DocumentBlocks): Kept['letters'] {
  const { pages } = read;
  const document = open(file);
  repairInMemory(document);
  return pages.map((page, at) => {
    const loaded = document.loadPage(at);
    const wanted = countLetters(
      // What the product takes for the second drawing of a text is counted by "drawn-twice.ts" here.
      drawnOnce(withoutSecond(lettersOf(loaded)))
        .map(({ text }) => text)
        .join(''),
    );
    loaded.destroy();
    const given = countLetters(textOfPage(page, read));
    const all = [...wanted.values()].reduce((sum, count) => sum + count, 0);
    return [all, missing(given, wanted), missing(wanted, given)] as const;
  });
}

if (process.argv[1] === import.meta.filename) {
  const isLayout = process.argv.includes('--layout');
  const layout = isLayout ? { layout: keepsLayout } : {};
  const [folder = '', name = '', isOne] = process.argv.slice(2).filter((one) => one !== '--layout');
  if (folder === '') throw new Error('Say where to keep it');
  mkdirSync(folder, { recursive: true });
  const made = path.join(spikeFiles, 'made');
  // Seven more files with Arabic tables, for "tables/score.ts".
  const files = [publicFiles, path.join(publicFiles, 'arabic-tables'), made].flatMap((from) =>
    readdirSync(from)
      .filter((own) => own.endsWith('.pdf') && own.includes(name))
      .map((own) => path.join(from, own)),
  );
  if (isOne === undefined) {
    const queue = files.sort((a, b) => statSync(b).size - statSync(a).size);
    const next = (file: string) =>
      new Promise<void>((resolve) => {
        const child = spawn(
          process.execPath,
          [
            import.meta.filename,
            ...[folder, path.basename(file), 'one'],
            ...(isLayout ? ['--layout'] : []),
          ],
          { stdio: ['ignore', 'inherit', 'inherit'] },
        );
        child.on('close', () => {
          resolve();
        });
      });
    await Promise.all(
      Array.from({ length: AT_A_TIME }, async () => {
        for (let file = queue.shift(); file !== undefined; file = queue.shift()) await next(file);
      }),
    );
  } else {
    const file = files.find((own) => path.basename(own) === name) ?? '';
    const read = documentBlocks(mupdf, () => open(file), undefined, layout);
    const letters = lettersKept(file, read);
    const problems = blocksProblems(read);
    const hasTags = read.pages.some(({ source }) => source === 'tags');
    const kept: Kept = {
      pages: read.pages,
      problems,
      ...(read.furniture === undefined ? {} : { furniture: [...read.furniture] }),
      letters,
      pictures: read.pictures.size,
      ...(hasTags
        ? {
            places: documentBlocks(mupdf, () => open(file), undefined, {
              usesTags: false,
              ...layout,
            }).pages,
          }
        : {}),
    };
    writeFileSync(path.join(folder, `${name}.json`), JSON.stringify(kept));
    const sum = (which: 0 | 1 | 2) => letters.reduce((all, own) => all + own[which], 0);
    const bad = letters.flatMap(([, lost, added], at) =>
      lost + added > 0 ? [`${String(at + 1)}:-${String(lost)}+${String(added)}`] : [],
    );
    console.log(
      `${name.slice(0, 50)}: ${String(read.pages.length)} pages, ${String(read.pages.filter(({ source }) => source === 'tags').length)} by tags, ${String(read.pictures.size)} pictures, problems ${String(problems.length)}, lost ${String(sum(1))}, added ${String(sum(2))} of ${String(sum(0))} ${bad.slice(0, 12).join(' ')}`,
    );
  }
}
