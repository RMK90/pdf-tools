import {
  blocksProblems,
  partsOfRecognised,
  readBlocks,
  textOfBlock,
  withDots,
  type PageParts,
} from '../../../packages/reading/src/index.ts';
import type { Block } from './blocks.ts';
import { asSpikeBlocks } from './product-blocks.ts';
import { keptScans } from './scan-pages.ts';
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
const [folder = '', ...flags] = process.argv.slice(2);
const state = flags.includes('--poor') ? 'poor' : 'clean';
const showsPages = flags.includes('--pages');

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

async function score(): Promise<void> {
  const sums = new Map<string, Map<string, number>>();
  const add = (group: string, one: Structure, more: Readonly<Record<string, number>>) => {
    const sum = sums.get(group) ?? new Map<string, number>();
    sums.set(group, sum);
    for (const [name, value] of Object.entries({ ...one, ...more }))
      sum.set(name, (sum.get(name) ?? 0) + value);
  };
  let problems = 0;
  for (const [nth, { name, kept }] of (await keptScans(folder, 'public', state)).entries()) {
    const half = nth % 2 === 0 ? 'chosen on' : 'judged on';
    const { own, read, hasFields } = kept;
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

if (folder === '') throw new Error('Name a folder to keep what was read');
await score();
