import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { textOfBlock, type Block } from './blocks.ts';
import { readDocx } from './docx-read.ts';
import { writeDocx } from './docx-write.ts';
import { publicFiles, samples } from './files.ts';
import { partsOf, type Tag } from './page.ts';
import type { Box } from '../../../packages/reading/src/index.ts';
import { planPages } from './plan.ts';
import { scoreStructure, type Structure, type Wanted } from './score.ts';

/**
 * Pages that the prototype was not made with: four of every public file, spread evenly, without those of
 * the yardstick. Says which files have tags, whether every letter of a page is in the .docx, and how far
 * the places alone agree with the tags. Usage: node scripts/spikes/word/unseen.ts [--pages]
 */
const PAGES = 4;
const showsPages = process.argv.includes('--pages');

/** Letters and digits alone, counted: signs of a list and hyphens at the end of a line change on the way. */
function lettersOf(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const letter of text.normalize('NFKC').match(/[\p{L}\p{N}]/gu) ?? [])
    counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return counts;
}
const sizeOf = (counts: ReadonlyMap<string, number>) =>
  [...counts.values()].reduce((sum, count) => sum + count, 0);
const missingFrom = (given: ReadonlyMap<string, number>, wanted: ReadonlyMap<string, number>) =>
  [...wanted].reduce((sum, [key, count]) => sum + Math.max(0, count - (given.get(key) ?? 0)), 0);

const wantedOf = (block: Block): Wanted =>
  block.kind === 'table'
    ? {
        kind: 'table',
        isRtl: block.isRtl,
        line: textOfBlock(block),
        columns: Math.max(...block.rows.map((cells) => cells.length)),
        rows: [block.rows.length, block.rows.length],
      }
    : {
        kind: block.kind,
        isRtl: block.isRtl,
        line: textOfBlock(block).split(' ').slice(0, 8).join(' '),
      };

/** Places of all text that the file itself calls decoration. */
const decorationIn = (tag: Tag, isInside = false): Box[] =>
  tag.children.flatMap((child) =>
    'name' in child
      ? decorationIn(child, isInside || child.name === 'Artifact')
      : isInside
        ? [child]
        : [],
  );

const tagged: string[] = [];
const untagged: string[] = [];
const totals = {
  pages: 0,
  empty: 0,
  whole: 0,
  wholeButDecoration: 0,
  byTags: 0,
  lost: 0,
  added: 0,
  letters: 0,
};
const agreements: { readonly hasFields: boolean; readonly one: Structure }[] = [];
for (const name of readdirSync(publicFiles).filter((own) => own.endsWith('.pdf'))) {
  const file = path.join(publicFiles, name);
  const document = mupdf.Document.openDocument(readFileSync(file), 'application/pdf');
  const root = document.asPDF()?.getTrailer().get('Root', 'StructTreeRoot');
  (root === undefined || root.isNull() ? untagged : tagged).push(name);
  const known = samples.find((sample) => path.basename(sample.file) === name)?.pages ?? [];
  const count = document.countPages();
  const chosen = new Set(
    Array.from({ length: PAGES }, (_, at) => Math.floor(((at + 0.5) * count) / PAGES) + 1),
  );
  for (const page of [...chosen].filter((own) => !known.includes(own))) {
    totals.pages++;
    const parts = partsOf(document, page);
    const all = lettersOf(parts.letters.map(({ text }) => text).join(''));
    if (sizeOf(all) < 20) {
      totals.empty++;
      continue;
    }
    const [plan] = planPages([parts]);
    const [places] = planPages([parts], 'places');
    if (plan === undefined || places === undefined) continue;
    const read = readDocx(writeDocx(plan.sections));
    const given = lettersOf(read.map(textOfBlock).join(' '));
    const lost = Math.max(0, missingFrom(given, all) - plan.left);
    const added = missingFrom(all, given);
    totals.letters += sizeOf(all);
    totals.lost += lost;
    totals.added += added;
    if (lost === 0 && added === 0) totals.whole++;
    const boxes = parts.tags === undefined ? [] : decorationIn(parts.tags);
    const decoration = parts.letters.filter(
      ({ text, left, right, top, bottom }) =>
        /[\p{L}\p{N}]/u.test(text) &&
        boxes.some(
          ([a, b, c, d]) =>
            (left + right) / 2 > a &&
            (left + right) / 2 < c &&
            (top + bottom) / 2 > b &&
            (top + bottom) / 2 < d,
        ),
    ).length;
    if (lost <= decoration && added === 0) totals.wholeButDecoration++;
    if (plan.from === 'tags') {
      totals.byTags++;
      const one = scoreStructure(plan.blocks.map(wantedOf), places.blocks);
      const loaded = document.loadPage(page - 1);
      const hasFields = loaded instanceof mupdf.PDFPage && loaded.getWidgets().length > 0;
      agreements.push({ hasFields, one });
      if (showsPages)
        console.log(
          `agree ${name.slice(0, 50)} ${String(page)}: ${String(one.found)} of ${String(one.wanted)}, extra ${String(one.extra)}, order ${String(one.pairsInOrder)} of ${String(one.pairs)}`,
        );
    }
    if (showsPages)
      console.log(
        `${name.slice(0, 60)} ${String(page)}: ${plan.from}, lost ${String(lost)} (decoration ${String(decoration)}), added ${String(added)}, left out ${String(plan.left)} of ${String(sizeOf(all))}`,
      );
  }
  document.destroy();
}
console.log(`tagged ${String(tagged.length)}, not tagged ${String(untagged.length)}:`);
console.log(untagged.join('\n'));
console.log(totals);
for (const hasFields of [true, false]) {
  const own = agreements.filter((page) => page.hasFields === hasFields).map(({ one }) => one);
  console.log(`\n${String(own.length)} pages ${hasFields ? 'with' : 'without'} form fields`);
  for (const key of Object.keys(own[0] ?? {}) as (keyof Structure)[])
    console.log(
      key,
      own.reduce((all, one) => all + one[key], 0),
    );
}
