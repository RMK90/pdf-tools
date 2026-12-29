import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import {
  readPages,
  textOf,
  textOfBlock,
  type PageBlocks,
  type Table,
} from '../../../../packages/reading/src/index.ts';
import type { Block } from '../blocks.ts';
import { readDocx } from '../docx-read.ts';
import { spikeFiles } from '../files.ts';
import { partsOf, type StyledLetter } from '../page.ts';
import { planPages } from '../plan.ts';
import { repairInMemory, type Kept } from '../reader.ts';
import { wordsIn } from '../score.ts';
import { tableSamples, tableTruths, type TableTruth } from './files.ts';

/**
 * Holds tables against those of the public Arabic files: rows, columns, and whether the first word of
 * every cell stands in the right cell. Folders with .docx files, named like the entries of truth.json,
 * are scored too, whoever wrote them. What the reader of the product found is scored if "reader.ts" kept it
 * in the folder that PDF_TOOLS_BLOCKS names.
 * Usage: node scripts/spikes/word/tables/score.ts [folder with .docx ...]
 */
type Grid = readonly (readonly string[])[];

/**
 * Its first word, with the letters in one fixed order, as in score.ts. A low quotation mark in a number is
 * the comma that it shows, which our writer makes of it.
 */
const firstOf = (text: string) =>
  Array.from((wordsIn(text.replace(/(?<=\p{Nd})\u201A(?=\p{Nd})/gu, ','))[0] ?? '').toLowerCase())
    .sort()
    .join('');

/** What stands in each cell, by row, and in it from the right. */
function wantedOf({ x, y, spans, unsure }: TableTruth, letters: readonly StyledLetter[]): Grid {
  const columns = x.length - 1;
  return y.slice(1).map((_, row) =>
    Array.from({ length: columns }, (__, column) => {
      if (unsure?.includes(row) === true) return '';
      const span = spans.find(
        ([top = 0, first = 0, tall = 1, wide = 1]) =>
          row >= top && row < top + tall && column >= first && column < first + wide,
      );
      const [top, first, tall, wide] = span ?? [row, column, 1, 1];
      if (top !== row || first !== column) return '';
      const [left = 0, right = 0] = [x[columns - column - (wide ?? 1)], x[columns - column]];
      const [above = 0, below = 0] = [y[row], y[row + (tall ?? 1)]];
      const inside = letters.filter((letter) => {
        const [middleX, middleY] = [
          (letter.left + letter.right) / 2,
          (letter.top + letter.bottom) / 2,
        ];
        return middleX > left && middleX < right && middleY > above && middleY < below;
      });
      return firstOf(readPages([inside]).map(textOf).join(' '));
    }),
  );
}

interface Score {
  readonly rows: number;
  readonly columns: number;
  readonly right: number;
}

/** A row more at the top, such as a title that was taken for one, is one fault and not a hundred. */
function scoreTable(truth: TableTruth, wanted: Grid, tables: readonly Grid[]): Score | undefined {
  const scores = tables.flatMap((table) => {
    const columns = Math.max(0, ...table.map((cells) => cells.length));
    const words = table.map((cells) => cells.map(firstOf));
    const turned = words.map((cells) => [
      ...Array.from({ length: columns - cells.length }, () => ''),
      ...cells.toReversed(),
    ]);
    return (truth.direction === 'both' ? [words, turned] : [words]).flatMap((grid) =>
      [-2, -1, 0, 1, 2].map((down) => ({
        rows: table.length,
        columns,
        right: wanted
          .flatMap((cells, row) =>
            cells.map((word, column) => word !== '' && grid[row + down]?.[column] === word),
          )
          .filter(Boolean).length,
      })),
    );
  });
  return scores.sort((a, b) => b.right - a.right).find(({ right }) => right > 0);
}

const gridsIn = (blocks: readonly Block[]): Grid[] =>
  blocks.flatMap((block) => (block.kind === 'table' ? [block.rows] : []));

/** A cell that covers others stands in the first of its places, and the others are empty. */
function gridOf({ rows, columns }: Table): Grid {
  const grid = rows.map(() => columns.map((): string | undefined => undefined));
  for (const [at, cells] of rows.entries())
    for (const { blocks, columnSpan, rowSpan } of cells) {
      const first = grid[at]?.indexOf(undefined) ?? 0;
      for (const row of grid.slice(at, at + rowSpan)) row.fill('', first, first + columnSpan);
      grid[at]?.splice(first, 1, blocks.map(textOfBlock).join(' '));
    }
  return grid.map((cells) => cells.map((text) => text ?? ''));
}
const kept = process.env['PDF_TOOLS_BLOCKS'];
const gridsOnPage = (page: PageBlocks | undefined): Grid[] =>
  (page?.sections ?? []).flatMap(({ blocks }) =>
    blocks.flatMap((block) => (block.kind === 'table' ? [gridOf(block)] : [])),
  );
function gridsOfProduct(file: string, page: number): [string, Grid[]][] {
  if (kept === undefined) return [];
  const own = JSON.parse(
    readFileSync(path.join(kept, `${path.basename(file)}.json`), 'utf8'),
  ) as Kept;
  return [
    ['product, tags first', gridsOnPage(own.pages[page - 1])],
    ['product, places', gridsOnPage((own.places ?? own.pages)[page - 1])],
  ];
}

const folders = process.argv.slice(2);
const all = new Map<string, { cells: number; right: number; shape: number }>();
for (const [at, [name, truth]] of tableTruths.entries()) {
  const file = tableSamples[at]?.file ?? '';
  const open = () => mupdf.Document.openDocument(readFileSync(file), 'application/pdf');
  const parts = partsOf(open(), truth.page);
  // The product repairs the letters first, so its words are held against the repaired ones.
  const repaired = open();
  const pdf = repaired.asPDF();
  if (pdf !== null) repairInMemory(pdf);
  const wantedRepaired = wantedOf(truth, partsOf(repaired, truth.page).letters);
  const wanted = wantedOf(truth, parts.letters);
  const cells = wanted.flat().filter((word) => word !== '').length;
  const [rows, columns] = [truth.y.length - 1, truth.x.length - 1];
  console.log(
    `\n${name}: ${String(rows)} x ${String(columns)}, ${String(cells)} cells with a word`,
  );
  const systems: [string, Grid[]][] = [
    ['prototype, tags first', gridsIn(planPages([parts]).flatMap(({ blocks }) => blocks))],
    ['prototype, places', gridsIn(planPages([parts], 'places').flatMap(({ blocks }) => blocks))],
    ...gridsOfProduct(file, truth.page),
    ...[path.join(spikeFiles, 'out/reamkit-tags'), path.join(spikeFiles, 'out/reamkit-places')]
      .concat(folders)
      .map((folder) => [path.basename(folder), path.join(folder, `${name}.docx`)] as const)
      .filter(([, docx]) => existsSync(docx))
      .map(([system, docx]): [string, Grid[]] => [system, gridsIn(readDocx(readFileSync(docx)))]),
  ];
  for (const [system, tables] of systems) {
    const best = scoreTable(truth, system.startsWith('product') ? wantedRepaired : wanted, tables);
    const isShape = best?.rows === rows && best.columns === columns;
    const sum = all.get(system) ?? { cells: 0, right: 0, shape: 0 };
    all.set(system, {
      cells: sum.cells + cells,
      right: sum.right + (best?.right ?? 0),
      shape: sum.shape + (isShape ? 1 : 0),
    });
    console.log(
      `  ${system}: ${best === undefined ? 'none' : `${String(best.rows)} x ${String(best.columns)}, ${String(best.right)} cells right`}, ${String(tables.length)} tables on the page`,
    );
  }
}
console.log('');
for (const [system, { cells, right, shape }] of all)
  console.log(
    `${system}: ${String(shape)} of ${String(tableTruths.length)} with the right rows and columns, ${String(right)} of ${String(cells)} cells`,
  );
