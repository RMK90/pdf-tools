import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { PageBlocks } from '../../../../packages/reading/src/index.ts';
import type { Kept } from '../reader.ts';
import { gridOf } from './grid.ts';

/**
 * Do the tables that places alone find say what the tags say? On every page that is read by its tags and
 * has a table there, or one by places. Counted are neighbours: two cells that follow each other in a row or
 * in a column, empty ones between them left out. Tags are not always right, so this is agreement.
 * Usage: node scripts/spikes/word/tables/agree.ts <folder of reader.ts> [--pages] [part of a name]
 */
const [folder = '', ...more] = process.argv.slice(2);
const showsPages = more.includes('--pages');
const name = more.find((one) => !one.startsWith('--')) ?? '';

const keyOf = (text: string) => text.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '');

function neighboursIn(page: PageBlocks | undefined): Map<string, number> {
  const all = new Map<string, number>();
  const add = (side: string, cells: readonly string[]) => {
    const keys = cells.map(keyOf).filter((key) => key !== '');
    for (const [at, key] of keys.slice(1).entries()) {
      // Tables in two languages can be read from either side.
      const both = [keys[at] ?? '', key];
      const pair = `${side} ${(side === 'row' ? both.sort() : both).join(' ')}`;
      all.set(pair, (all.get(pair) ?? 0) + 1);
    }
  };
  for (const { blocks } of page?.sections ?? [])
    for (const block of blocks) {
      if (block.kind !== 'table') continue;
      const grid = gridOf(block);
      for (const row of grid) add('row', row);
      for (const column of block.columns.keys())
        add(
          'column',
          grid.map((row) => row[column] ?? ''),
        );
    }
  return all;
}
const sizeOf = (all: ReadonlyMap<string, number>) => [...all.values()].reduce((a, b) => a + b, 0);

const totals = { wanted: 0, given: 0, right: 0, good: 0, some: 0, none: 0, extra: 0 };
for (const file of readdirSync(folder).filter((own) => own.includes(name))) {
  const { pages, places } = JSON.parse(readFileSync(path.join(folder, file), 'utf8')) as Kept;
  if (places === undefined) continue;
  const own = { wanted: 0, given: 0, right: 0, good: 0, some: 0, none: 0, extra: 0 };
  const shown: string[] = [];
  for (const [at, page] of pages.entries()) {
    if (page.source !== 'tags') continue;
    const [wanted, given] = [neighboursIn(page), neighboursIn(places[at])];
    const right = [...wanted].reduce(
      (sum, [pair, count]) => sum + Math.min(count, given.get(pair) ?? 0),
      0,
    );
    const [all, found] = [sizeOf(wanted), sizeOf(given)];
    if (all === 0 && found === 0) continue;
    own.wanted += all;
    own.given += found;
    own.right += right;
    const kind = all === 0 ? 'extra' : right >= all * 0.9 ? 'good' : right > 0 ? 'some' : 'none';
    own[kind]++;
    shown.push(`${String(at + 1)}:${kind} ${String(right)}/${String(all)}/${String(found)}`);
  }
  if (own.wanted + own.given === 0) continue;
  for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += own[key];
  console.log(file.slice(0, 50), JSON.stringify(own));
  if (showsPages) console.log('   ', shown.join('  '));
}
const share = (part: number, all: number) => `${((100 * part) / Math.max(all, 1)).toFixed(1)}%`;
console.log(
  `neighbours: ${share(totals.right, totals.wanted)} of ${String(totals.wanted)} found, ${share(totals.right, totals.given)} of ${String(totals.given)} given are right; pages with at least 90% ${String(totals.good)}, with some ${String(totals.some)}, with none ${String(totals.none)}, with a table that the tags do not have ${String(totals.extra)}`,
);
