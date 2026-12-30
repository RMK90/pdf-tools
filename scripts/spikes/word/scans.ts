import { fork } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { nodeTesseract } from '../../../apps/tool-frame/src/recognise/node.ts';
import { greyOf, scaleFor, type Drawn } from '../../../apps/tool-frame/src/recognise/picture.ts';
import { readPage } from '../../../apps/tool-frame/src/recognise/read-page.ts';
import { pagePartsOf } from '../../../packages/pdf-core/src/blocks/page-parts.ts';
import { PictureStore } from '../../../packages/pdf-core/src/blocks/pictures.ts';
import { tagSource } from '../../../packages/pdf-core/src/blocks/tags.ts';
import { planRepair, writeTables } from '../../../packages/pdf-core/src/repair-arabic/plan.ts';
import { writeTable } from '../../../packages/pdf-core/src/repair-arabic/table.ts';
import {
  blocksProblems,
  partsOfRecognised,
  readBlocks,
  textOfBlock,
  withDots,
  type PageBlocks,
  type PageParts,
  type RecognisedPage,
} from '../../../packages/reading/src/index.ts';
import { poorScan } from '../ocr/pictures.mjs';
import type { Block } from './blocks.ts';
import { publicFiles } from './files.ts';
import { asSpikeBlocks } from './product-blocks.ts';
import { scoreStructure, wordsIn, type Structure, type Wanted } from './score.ts';

/**
 * Pages of the public files as if they were scans: three in a row from the middle of each, drawn, read by
 * text recognition and turned into blocks. How far do these agree with the blocks of the same pages by
 * their own text? That is agreement and not truth. The first run reads the pages into the folder, which
 * takes minutes. Later ones only score, in seconds.
 *
 * The limits for headings were chosen on every other file, and are judged on the rest.
 *
 *   PDF_TOOLS_FILES=<main> node scripts/spikes/word/scans.ts <folder> [--poor] [--pages]
 */
const PROCESSES = 4;
const IN_A_ROW = 3;
const [folder = '', ...flags] = process.argv.slice(2);
const state = flags.includes('--poor') ? 'poor' : 'clean';
const showsPages = flags.includes('--pages');

interface Kept {
  readonly own: PageBlocks[];
  readonly read: RecognisedPage[];
  readonly hasFields: boolean;
}
const files = readdirSync(publicFiles)
  .filter((name) => name.endsWith('.pdf'))
  .sort();
const keptAs = (name: string) => path.join(folder, `${name.slice(0, -4)}.${state}.json`);

async function readAll(): Promise<void> {
  await Promise.all(
    Array.from(
      { length: PROCESSES },
      (_, part) =>
        new Promise<void>((resolve, reject) => {
          const child = fork(import.meta.filename, [folder, ...flags, String(part)]);
          child.on('exit', (code) => {
            if (code === 0) resolve();
            else reject(new Error(`Part ${String(part)} failed`));
          });
        }),
    ),
  );
}

/** A PDF has no other pages, which the types of the engine do not say. */
function pageOf(document: mupdf.PDFDocument, at: number): mupdf.PDFPage {
  const page = document.loadPage(at);
  if (!(page instanceof mupdf.PDFPage)) throw new Error('Not the page of a PDF');
  return page;
}

async function read(part: number): Promise<void> {
  const engines = new Map<string, Awaited<ReturnType<typeof nodeTesseract>>>();
  for (const [at, name] of files.entries()) {
    if (at % PROCESSES !== part || existsSync(keptAs(name))) continue;
    const document = mupdf.Document.openDocument(
      readFileSync(path.join(publicFiles, name)),
      'application/pdf',
    ).asPDF();
    if (document === null) throw new Error(`${name} is no PDF`);
    const { fonts } = planRepair(mupdf, document, () => undefined);
    if (fonts.length > 0)
      writeTables(document, fonts, ({ after, size }) => writeTable(after, size));
    const count = document.countPages();
    const first = Math.max(0, Math.floor((count - IN_A_ROW) / 2));
    const pages = Array.from({ length: Math.min(IN_A_ROW, count) }, (_, nth) => first + nth);
    const store = new PictureStore(mupdf);
    const tags = tagSource(document);
    const parts = pages.map((page) => pagePartsOf(pageOf(document, page), store, tags));
    const text = parts.flatMap(({ letters }) => letters.map((one) => one.text)).join('');
    const arabic = text.match(/\p{Script=Arabic}/gu)?.length ?? 0;
    const language =
      arabic * 2 > (text.match(/\p{L}/gu)?.length ?? 0)
        ? 'ar'
        : /^www-boe/.test(name)
          ? 'es'
          : 'en';
    const engine = engines.get(language) ?? (await nodeTesseract([language]));
    engines.set(language, engine);
    const kept: Kept = {
      own: readBlocks(parts, store.pictures).pages.map((page) => page),
      read: pages.map((page, nth) => {
        const loaded = pageOf(document, page);
        const [left, top, right, bottom] = loaded.getBounds();
        const size = [right - left, bottom - top] as const;
        return readPage(engine, { page: nth, size, drawn: drawn(loaded, size) }, language);
      }),
      hasFields: parts.some((one: PageParts) => one.hasFields),
    };
    writeFileSync(keptAs(name), JSON.stringify(kept));
    document.destroy();
  }
}

function drawn(page: mupdf.PDFPage, size: readonly [number, number]): Drawn {
  const scale = scaleFor(size);
  const pixmap = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, true);
  const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
  const own = pixmap.getPixels();
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let at = 0; at < width * height; at++) {
    const alpha = own[at * 4 + 3] ?? 255;
    for (let colour = 0; colour < 3; colour++)
      pixels[at * 4 + colour] = (own[at * 4 + colour] ?? 0) + 255 - alpha;
    pixels[at * 4 + 3] = 255;
  }
  pixmap.destroy();
  if (state === 'clean') return { width, height, pixels };
  const { dots } = greyOf({ width, height, pixels });
  const poor = poorScan({ width, height, data: Float32Array.from(dots) }, scale * 72);
  for (const [at, light] of poor.data.entries()) pixels.fill(light, at * 4, at * 4 + 3);
  return { width, height, pixels };
}

function wantedOf(block: Block): Wanted {
  if (block.kind === 'table') {
    const text = block.rows.map((cells) => cells.join(' ')).join(' ');
    return {
      kind: 'table',
      isRtl: block.isRtl,
      line: text,
      columns: Math.max(...block.rows.map((cells) => cells.length)),
      rows: [block.rows.length, block.rows.length],
    };
  }
  const text = block.runs.map((run) => run.text).join('');
  return { kind: block.kind, isRtl: block.isRtl, line: text.split(' ').slice(0, 8).join(' ') };
}

function score(): void {
  const sums = new Map<string, Map<string, number>>();
  const add = (group: string, one: Structure, more: Readonly<Record<string, number>>) => {
    const sum = sums.get(group) ?? new Map<string, number>();
    sums.set(group, sum);
    for (const [name, value] of Object.entries({ ...one, ...more }))
      sum.set(name, (sum.get(name) ?? 0) + value);
  };
  let problems = 0;
  for (const [nth, name] of files.entries()) {
    const half = nth % 2 === 0 ? 'chosen on' : 'judged on';
    const { own, read, hasFields } = JSON.parse(readFileSync(keptAs(name), 'utf8')) as Kept;
    const pages = withDots(read);
    if (hasFields) continue;
    const parts = partsOfRecognised(pages);
    const given = readBlocks(
      pages.map(({ page }) => parts.get(page) as PageParts),
      new Map(),
    );
    problems += blocksProblems(given).length;
    for (const [at, page] of own.entries()) {
      const truth = asSpikeBlocks(page);
      const mine = given.pages[at];
      const words = wordsIn(truth.map((one) => textOfSpike(one)).join(' ')).length;
      if (mine === undefined || words < 20) continue;
      const one = scoreStructure(truth.map(wantedOf), asSpikeBlocks(mine));
      const said = mine.sections.flatMap(({ blocks }) => blocks.map(textOfBlock)).join('\n');
      const lost =
        lettersOf(pages[at]?.lines.flatMap((line) => line.words.map(({ text }) => text)) ?? []) -
        lettersOf([said, ...mine.leftOut.map(({ text }) => text)]);
      const isRtl = truth.filter((block) => block.isRtl).length * 2 > truth.length;
      add(`${isRtl ? 'arabic' : 'others'}, ${half}`, one, { pages: 1, lost });
      if (showsPages)
        console.log(
          `${name.slice(0, 50)} ${String(at)}: ${String(one.found)} of ${String(one.wanted)}, extra ${String(one.extra)}, headings ${String(one.headings)} of ${String(one.headingsWanted)} wrong ${String(one.wrongHeadings)}, items ${String(one.items)} of ${String(one.itemsWanted)}, tables ${String(one.tables)} of ${String(one.tablesWanted)} wrong ${String(one.wrongTables)}, lost ${String(lost)}`,
        );
    }
  }
  console.log(`${state}, problems with the contract: ${String(problems)}`);
  console.table(
    Object.fromEntries([...sums].map(([group, sum]) => [group, Object.fromEntries(sum)])),
  );
}

const textOfSpike = (block: Block): string =>
  block.kind === 'table'
    ? block.rows.map((cells) => cells.join(' ')).join(' ')
    : block.runs.map(({ text }) => text).join('');
/** Labels of lists are in the text of a block, and a hyphen at the end of a line goes. */
const lettersOf = (texts: readonly string[]): number =>
  texts.join('').match(/[\p{L}\p{N}]/gu)?.length ?? 0;

if (process.send !== undefined) await read(Number(flags.find((one) => /^\d+$/.test(one))));
else {
  if (folder === '') throw new Error('Name a folder to keep what was read');
  mkdirSync(folder, { recursive: true });
  if (files.some((name) => !existsSync(keptAs(name)))) await readAll();
  score();
}
