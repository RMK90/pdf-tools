import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { drawnLines } from '../../apps/tool-frame/src/recognise/drawn-lines.ts';
import { evenLight, dpiOf, greyOf } from '../../apps/tool-frame/src/recognise/picture.ts';
import {
  partsOfRecognised,
  readBlocks,
  scannedTables,
  textOfBlock,
  withDots,
  type Box,
  type PageBlocks,
  type RecognisedPage,
  type Table,
} from '../../packages/reading/src/index.ts';
import {
  drawnPage,
  filesOf,
  keptAs,
  keptScans,
  openPdf,
  pageOf,
  sizeOf,
  type ScanSet,
  type ScanState,
} from '../spikes/word/scan-pages.ts';
import { wordsIn } from '../spikes/word/score.ts';
import { eitherWay, eitherWayAside, tablesAside, tablesOfScans } from './scan-truth.ts';

/**
 * The tables of scanned pages, before and after the finder for them (docs/tools/scan-to-excel.md).
 *
 * "public" are three pages of each public file, drawn as if they were scans: their own text says which tables
 * are there. That is agreement and not truth. "real" is paper that was scanned: "scan-truth.ts" says what is
 * on those pages. "public-aside" and "real-aside" are other pages, to judge on: do not look at them while you
 * make rules.
 *
 *   PDF_TOOLS_FILES=<main> node scripts/public-files/scan-tables.ts <folder> [--set=real|public-aside|real-aside]
 *     [--poor] [--before] [--pages] [--show=<part of a name>]
 *
 * The first run reads the pages into the folder, which takes minutes. Later ones take seconds.
 */
const [folder = '', ...flags] = process.argv.slice(2);
if (folder === '' || folder.startsWith('--'))
  throw new Error('Name a folder to keep what was read');
const named = flags.find((flag) => flag.startsWith('--set='))?.slice('--set='.length);
const set =
  (['real', 'public-aside', 'real-aside'] satisfies ScanSet[]).find((one) => one === named) ??
  'public';
/** Whether the pages have text of their own, which says what is there. */
const hasText = set === 'public' || set === 'public-aside';
const [truth, isEither] =
  set === 'real' ? [tablesOfScans, eitherWay] : [tablesAside, eitherWayAside];
const state: ScanState = flags.includes('--poor') ? 'poor' : 'clean';
const isBefore = flags.includes('--before');
const shown = flags.find((flag) => flag.startsWith('--show='))?.slice('--show='.length);

/** The lines that are drawn on the pages of a file. Kept as well: delete them after a change of the finder. */
function linesOn(name: string, pages: readonly RecognisedPage[]): Box[][] {
  const kept = keptAs(folder, set, name, `${state}.lines`);
  if (existsSync(kept)) return JSON.parse(readFileSync(kept, 'utf8')) as Box[][];
  const own = filesOf(set).find((file) => file.name === name);
  if (own === undefined) throw new Error(`${name} is not in the set`);
  const document = openPdf(own.file);
  const numbers = own.pages(document.countPages());
  const lines = pages.map(({ page, slant, lines: text }): Box[] => {
    const loaded = pageOf(document, numbers[page] ?? 0);
    const [size, drawn] = [sizeOf(loaded), drawnPage(loaded, state)];
    const dpi = dpiOf(drawn, size);
    const words = text.flatMap((line) => line.words.map(({ box }) => box));
    return drawnLines(evenLight(greyOf(drawn), dpi), { size, dpi, slant, words });
  });
  document.destroy();
  writeFileSync(kept, JSON.stringify(lines));
  return lines;
}

const tablesOf = ({ sections }: PageBlocks): Table[] =>
  sections.flatMap(({ blocks }) => blocks.filter((block) => block.kind === 'table'));
const textIn = (table: Table): string[][] =>
  table.rows.map((cells) => cells.map(({ blocks }) => blocks.map(textOfBlock).join(' ').trim()));
const hasFigure = (text: string) => /\p{Nd}/u.test(text) && !/\p{L}{3}/u.test(text);

/** Every cell in its column, also below one that reaches down. */
function placed(table: Table): string[][] {
  const taken: number[] = table.columns.map(() => 0);
  const texts = textIn(table);
  return table.rows.map((cells, row) => {
    const out = table.columns.map(() => '');
    const free = taken.map((left) => left === 0);
    for (const [at, left] of taken.entries()) taken[at] = Math.max(0, left - 1);
    let column = 0;
    for (const [nth, { columnSpan, rowSpan }] of cells.entries()) {
      while (column < out.length && free[column] !== true) column++;
      out[column] = texts[row]?.[nth] ?? '';
      for (let more = 0; more < columnSpan; more++) taken[column + more] = rowSpan - 1;
      column += columnSpan;
    }
    return out;
  });
}
const keyOf = (text: string) => wordsIn(text).join(' ').toLowerCase();

/** How many filled cells of a table stand in the same column of the most alike row of the other. */
function sameCells(wanted: Table, given: Table): readonly [same: number, all: number] {
  const [one, other] = [wanted, given].map((table) => placed(table).map((row) => row.map(keyOf)));
  let [same, all] = [0, 0];
  for (const row of one ?? []) {
    all += row.filter((key) => key !== '').length;
    same += Math.max(
      0,
      ...(other ?? []).map((own) => row.filter((key, at) => key !== '' && key === own[at]).length),
    );
  }
  return [same, all];
}

const FOUND = 0.7;
/** The rows of a page with 90 of them were counted once. */
const NEARLY = 0.03;
function holds(wanted: Table, given: Table): boolean {
  const words = wordsIn(textOfBlock(wanted));
  const have = new Map<string, number>();
  for (const word of wordsIn(textOfBlock(given))) have.set(word, (have.get(word) ?? 0) + 1);
  const found = words.filter((word) => {
    const left = have.get(word) ?? 0;
    have.set(word, left - 1);
    return left > 0;
  });
  return found.length >= words.length * FOUND;
}

function show(where: string, tables: readonly Table[]): void {
  for (const table of tables) {
    console.log(
      `\n== ${where}: ${String(table.rows.length)} x ${String(table.columns.length)}, head ${String(table.headRows)}`,
    );
    for (const row of placed(table))
      console.log(row.map((text) => text.replace(/\s+/gu, ' ').slice(0, 26)).join(' ¦ '));
  }
}

const empty = { pages: 0, wanted: 0, found: 0, right: 0, columns: 0, wrong: 0, onPagesWithout: 0 };
const sums = { pages: { ...empty }, forms: { ...empty } };
let [same, all, merged, figures] = [0, 0, 0, 0];
let [rowsRight, rowsWanted] = [0, 0];
for (const { name, kept } of await keptScans(folder, set, state)) {
  const lines = isBefore ? undefined : linesOn(name, kept.read);
  const read = kept.read.map((page, at) => ({ ...page, drawnLines: lines?.[at] ?? [] }));
  const parts = [
    ...partsOfRecognised(withDots(read), isBefore ? undefined : scannedTables).values(),
  ];
  // The boxes of a form are no tables that anybody asks for, so they are counted by themselves.
  const sum = kept.hasFields ? sums.forms : sums.pages;
  const blocks = readBlocks(parts, new Map()).pages;
  for (const [at, page] of blocks.entries()) {
    const id = `${name}#${String(at)}`;
    const given = tablesOf(page);
    if (shown !== undefined && id.includes(shown)) show(id, given);
    sum.pages++;
    const says: string[] = [];
    if (hasText) {
      const wanted = kept.own[at] === undefined ? [] : tablesOf(kept.own[at]);
      const free = new Set(given);
      sum.wanted += wanted.length;
      const cellsOf = ({ rows, columns }: Table) => rows.length * columns.length;
      for (const table of wanted.toSorted((a, b) => cellsOf(b) - cellsOf(a))) {
        const own = [...free].find((one) => holds(table, one));
        const size = `${String(table.rows.length)}x${String(table.columns.length)}`;
        if (own === undefined) {
          says.push(`missed ${size}`);
          if (!kept.hasFields) all += sameCells(table, table)[1];
          continue;
        }
        free.delete(own);
        const cells = sameCells(table, own);
        if (!kept.hasFields) {
          same += cells[0];
          all += cells[1];
        }
        const isSameWidth = own.columns.length === table.columns.length;
        const isRight = isSameWidth && own.rows.length === table.rows.length;
        sum.found++;
        sum.columns += isSameWidth ? 1 : 0;
        sum.right += isRight ? 1 : 0;
        says.push(
          `${isRight ? 'right' : 'found'} ${size} as ${String(own.rows.length)}x${String(own.columns.length)}, ${String(cells[0])} of ${String(cells[1])} cells`,
        );
      }
      sum.wrong += free.size;
      if (wanted.length === 0) sum.onPagesWithout += free.size;
      for (const one of free)
        says.push(`WRONG ${String(one.rows.length)}x${String(one.columns.length)}`);
    } else {
      const wanted = truth[id] ?? [];
      sum.wanted += wanted.length;
      const free = [...given];
      for (const [columns, rows] of wanted) {
        rowsWanted += rows;
        const [best] = free
          .map((table) => ({ table, off: Math.abs(table.columns.length - columns) }))
          .sort((a, b) => a.off - b.off);
        if (best === undefined) {
          says.push(`missed ${String(rows)}x${String(columns)}`);
          continue;
        }
        free.splice(free.indexOf(best.table), 1);
        const own = placed(best.table).filter((row) => row.filter(hasFigure).length > 0).length;
        sum.found++;
        if (best.off === 0) sum.columns++;
        const isRight = best.off === 0 && Math.abs(own - rows) <= Math.max(1, rows * NEARLY);
        if (isRight) sum.right++;
        rowsRight += best.off === 0 ? Math.min(own, rows) : 0;
        says.push(
          `${best.off === 0 ? (isRight ? 'right' : 'columns') : 'found'} ${String(rows)}x${String(columns)} as ${String(own)}x${String(best.table.columns.length)}`,
        );
      }
      if (isEither.has(id)) free.length = 0;
      sum.wrong += free.length;
      if (wanted.length === 0) sum.onPagesWithout += free.length;
      for (const one of free)
        says.push(`WRONG ${String(one.rows.length)}x${String(one.columns.length)}`);
    }
    for (const text of given.flatMap((table) => textIn(table).flat())) {
      if (!hasFigure(text)) continue;
      figures++;
      // Two figures in one cell are two columns, or two rows, that were read as one.
      if (/\p{Nd}{4,}[^\p{Nd}]*\s+\p{Nd}{4,}|\p{Nd}[.,]\p{Nd}+\s+\p{Nd}+[.,]\p{Nd}/u.test(text))
        merged++;
    }
    if (flags.includes('--pages') && says.length > 0) console.log(`${id}: ${says.join('; ')}`);
  }
}
console.log(`${set}, ${state}, ${isBefore ? 'before' : 'after'}:`);
console.table(sums);
if (hasText) console.log(`right cells: ${String(same)} of ${String(all)}`);
else
  console.log(
    `rows with figures, in tables with the right columns: ${String(rowsRight)} of ${String(rowsWanted)}`,
  );
console.log(`cells with two figures: ${String(merged)} of ${String(figures)}`);
