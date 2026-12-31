import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { drawnLines } from '../../apps/tool-frame/src/recognise/drawn-lines.ts';
import { dpiOf, evenLight, greyOf } from '../../apps/tool-frame/src/recognise/picture.ts';
import { bytesSource, createMupdfEngine } from '../../packages/pdf-core/src/node.ts';
import { readXlsx, shownNumber } from '../../packages/pdf-core/src/xlsx/read/workbook.ts';
import type { RecognisedPage } from '../../packages/reading/src/index.ts';
import {
  drawnPage,
  filesOf,
  keptScans,
  openPdf,
  pageOf,
  sizeOf,
} from '../spikes/word/scan-pages.ts';
import { eitherWay, eitherWayAside, tablesAside, tablesOfScans } from './scan-truth.ts';

/**
 * Makes the page on which the owner marks the tables of the 13 real Arabic scans: each picture beside the cells
 * that the tool puts into Excel (docs/tools/scan-to-excel.md, "For the owner"). Pages whose table was not found
 * are shown too. It needs what "scan-tables.ts --set=real" and "--set=real-aside" have read.
 *
 *   PDF_TOOLS_FILES=<main> node scripts/public-files/scan-table-sheet.ts <folder with the readings> <folder for tables.html>
 *
 * The page asks nobody for anything: it opens from the disk, and keeps the marks in the browser.
 */
const [folder = '', out = ''] = process.argv.slice(2);
if (folder === '' || out === '')
  throw new Error('Name the folder with the readings and one for the page');
const PICTURES = 'tables-pictures';
const SCALE = 2.4;
/** In points, around the lines of a table. */
const AROUND = 26;

interface Shown {
  readonly id: string;
  readonly name: string;
  readonly page: number;
  /** How many tables Claude counted on the page, and how many came out. */
  readonly counted: number;
  readonly found: number;
  readonly isEither: boolean;
  /** Nothing, for the picture of a page on which some were not found. */
  readonly rows?: readonly (readonly string[])[];
  readonly isRtl?: boolean;
}

const wordsOf = (text: string) => text.match(/[\p{L}\p{N}]{2,}/gu) ?? [];

/** From where to where the lines stand that hold the words of a table. */
function heightsOf(rows: readonly (readonly string[])[], page: RecognisedPage) {
  const own = new Set(rows.flat().flatMap(wordsOf));
  const near = page.lines.filter((line) => {
    const words = line.words.flatMap(({ text }) => wordsOf(text));
    return words.length > 0 && words.filter((word) => own.has(word)).length > words.length / 2;
  });
  const [top, bottom] = [
    Math.min(...near.map(({ box }) => box[1])),
    Math.max(...near.map(({ box }) => box[3])),
  ];
  return near.length === 0 ? [0, page.height] : [top - AROUND, bottom + AROUND];
}

function picture(
  document: mupdf.PDFDocument,
  at: number,
  [top = 0, bottom = 0]: number[],
): Uint8Array {
  const page = pageOf(document, at);
  const [width, height] = sizeOf(page);
  const box = [0, Math.max(0, top), width, Math.min(height, bottom)].map((one) =>
    Math.round(one * SCALE),
  ) as [number, number, number, number];
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceGray, box, false);
  pixmap.clear(255);
  const device = new mupdf.DrawDevice(mupdf.Matrix.identity, pixmap);
  page.run(device, mupdf.Matrix.scale(SCALE, SCALE));
  device.close();
  return pixmap.asJPEG(70, false);
}

const shown: Shown[] = [];
mkdirSync(path.join(out, PICTURES), { recursive: true });
for (const set of ['real', 'real-aside'] as const) {
  const truth = set === 'real' ? tablesOfScans : tablesAside;
  const kept = new Map((await keptScans(folder, set, 'clean')).map((one) => [one.name, one.kept]));
  for (const { name, file, language, pages } of filesOf(set)) {
    if (language !== 'ar') continue;
    const document = openPdf(file);
    const numbers = pages(document.countPages());
    for (const [nth, read] of (kept.get(name)?.read ?? []).entries()) {
      const at = numbers[nth] ?? 0;
      const loaded = pageOf(document, at);
      const [size, drawn] = [sizeOf(loaded), drawnPage(loaded, 'clean')];
      const dpi = dpiOf(drawn, size);
      const words = read.lines.flatMap((line) => line.words.map(({ box }) => box));
      const lines = drawnLines(evenLight(greyOf(drawn), dpi), {
        size,
        dpi,
        slant: read.slant,
        words,
      });
      const page: RecognisedPage = { ...read, page: at, drawnLines: lines };
      const engine = createMupdfEngine();
      const id = engine.open(bytesSource(new Uint8Array(readFileSync(file))));
      const made = await engine.toExcel(id, { what: 'tables', name: '{page}' }, [page]);
      engine.close(id);
      const sheets = made.outcome === 'done' ? await readXlsx(made.file) : [];
      const own = sheets.filter((sheet) =>
        new RegExp(`^${String(at + 1)}(?!\\d)`).test(sheet.name),
      );
      const counted = truth[`${name}#${String(nth)}`]?.length ?? 0;
      const isEither = (set === 'real' ? eitherWay : eitherWayAside).has(`${name}#${String(nth)}`);
      const about = { name, page: at + 1, counted, found: own.length, isEither };
      const isRtl = read.direction === 'rtl';
      for (const [table, sheet] of own.entries()) {
        const rows = rowsOf(sheet);
        const key = `${name}-${String(at + 1)}-${String(table + 1)}`;
        shown.push({ id: key, ...about, rows, isRtl });
        writeFileSync(
          path.join(out, PICTURES, `${key}.jpg`),
          picture(document, at, heightsOf(rows, page)),
        );
      }
      if (counted > own.length) {
        const key = `${name}-${String(at + 1)}-page`;
        shown.push({ id: key, ...about });
        writeFileSync(
          path.join(out, PICTURES, `${key}.jpg`),
          picture(document, at, [0, page.height]),
        );
      }
    }
    document.destroy();
  }
}

/** The cells of a sheet by row and column, with the numbers as Excel shows them. */
function rowsOf({ cells }: Awaited<ReturnType<typeof readXlsx>>[number]): string[][] {
  const placed = [...cells].map(([at, cell]) => {
    const [, letters = 'A', row = '1'] = /^([A-Z]+)(\d+)$/.exec(at) ?? [];
    const column = Array.from(letters).reduce((sum, one) => sum * 26 + one.charCodeAt(0) - 64, 0);
    const text =
      cell.kind === 'number'
        ? shownNumber(cell.value, cell.format)
        : cell.kind === 'text'
          ? cell.text
          : '';
    return { row: Number(row) - 1, column: column - 1, text };
  });
  const width = Math.max(...placed.map(({ column }) => column)) + 1;
  // A row without any cell has a gap here.
  const out: (string[] | undefined)[] = [];
  for (const { row, column, text } of placed)
    (out[row] ??= Array.from({ length: width }, () => ''))[column] = text;
  return Array.from(out, (row) => row ?? Array.from({ length: width }, () => ''));
}

const template = readFileSync(new URL('scan-table-sheet.html', import.meta.url), 'utf8');
const data = JSON.stringify(shown).replaceAll('<', '\\u003c');
writeFileSync(
  path.join(out, 'tables.html'),
  template.replace('/*TABLES*/ []', () => data),
);
const tables = shown.filter(({ rows }) => rows !== undefined);
console.log(
  `${String(tables.length)} tables that came out, ${String(shown.length - tables.length)} pages with one that did not`,
);
