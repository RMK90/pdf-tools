import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { textOfBlock, type Block } from './blocks.ts';
import { readDocx } from './docx-read.ts';
import { ORDERED, writeDocx } from './docx-write.ts';
import { publicFiles, samples } from './files.ts';
import { partsOf } from './page.ts';
import { planPages } from './plan.ts';
import { asSpikeBlocks } from './product-blocks.ts';
import type { Kept } from './reader.ts';
import { scoreStructure, type Structure, type Wanted } from './score.ts';

/**
 * Pages that the prototype was not made with: four of every public file, spread evenly, without those of
 * the yardstick. Says which files have tags, whether every letter of a page is in the .docx, and how far
 * the places alone agree with the tags. Usage: node scripts/spikes/word/unseen.ts [--pages]
 */
const PAGES = 4;
const showsPages = process.argv.includes('--pages');

/**
 * Letters and digits alone, counted: signs of a list and hyphens at the end of a line change on the way.
 * Our reader writes the Persian ی of an Arabic text as ي, which is no loss.
 */
function lettersOf(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const letter of text
    .normalize('NFKC')
    .replaceAll('ی', 'ي')
    .match(/[\p{L}\p{N}]/gu) ?? [])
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

const tagged: string[] = [];
const untagged: string[] = [];
const totals = {
  pages: 0,
  empty: 0,
  whole: 0,
  wholeButTurned: 0,
  byTags: 0,
  lost: 0,
  added: 0,
  letters: 0,
};
/** What "reader.ts" kept of the reader of the product, if PDF_TOOLS_BLOCKS names the folder. */
const kept = process.env['PDF_TOOLS_BLOCKS'];
const product = { pages: 0, byTags: 0, lost: 0, added: 0, letters: 0, problems: 0 };
const ofProduct: { readonly hasFields: boolean; readonly one: Structure }[] = [];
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
  const read =
    kept === undefined
      ? undefined
      : (JSON.parse(readFileSync(path.join(kept, `${name}.json`), 'utf8')) as Kept);
  product.problems += read?.problems.length ?? 0;
  for (const page of [...chosen].filter((own) => !known.includes(own))) {
    totals.pages++;
    const [own, places] = [read?.pages[page - 1], read?.places?.[page - 1]];
    const counts = read?.letters[page - 1] ?? [0, 0, 0];
    if (own !== undefined && counts[0] >= 20) {
      product.pages++;
      product.letters += counts[0];
      product.lost += counts[1];
      product.added += counts[2];
      if (own.source === 'tags' && places !== undefined) {
        product.byTags++;
        const one = scoreStructure(asSpikeBlocks(own).map(wantedOf), asSpikeBlocks(places));
        ofProduct.push({ hasFields: own.notes.includes('form'), one });
        if (showsPages)
          console.log(
            `product ${name.slice(0, 50)} ${String(page)}: ${String(one.found)} of ${String(one.wanted)}, extra ${String(one.extra)}, order ${String(one.pairsInOrder)} of ${String(one.pairs)}`,
          );
      }
    }
    const parts = partsOf(document, page);
    const all = lettersOf(parts.letters.map(({ text }) => text).join(''));
    if (sizeOf(all) < 20) {
      totals.empty++;
      continue;
    }
    const [plan] = planPages([parts]);
    const [untaggedPlan] = planPages([parts], 'places');
    if (plan === undefined || untaggedPlan === undefined) continue;
    const written = readDocx(writeDocx(plan.sections));
    // Word keeps "1." of an item as numbering, not as text. It is not lost. Other signs are in the text.
    const labels = plan.blocks.flatMap((block) =>
      block.kind === 'item' && ORDERED.test(block.label ?? '') ? [block.label] : [],
    );
    const given = lettersOf([...written.map(textOfBlock), ...labels].join(' '));
    const lost = Math.max(0, missingFrom(given, all) - plan.left);
    const added = missingFrom(all, given);
    totals.letters += sizeOf(all);
    totals.lost += lost;
    totals.added += added;
    if (lost === 0 && added === 0) totals.whole++;
    // Text that stands upright beside the page, such as a note of the printer.
    const turned = parts.letters.filter(
      ({ text, turn }) => turn !== 0 && /[\p{L}\p{N}]/u.test(text),
    ).length;
    if (lost <= turned && added === 0) totals.wholeButTurned++;
    if (plan.from === 'tags') {
      totals.byTags++;
      const one = scoreStructure(plan.blocks.map(wantedOf), untaggedPlan.blocks);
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
        `${name.slice(0, 60)} ${String(page)}: ${plan.from}, lost ${String(lost)} (turned ${String(turned)}), added ${String(added)}, left out ${String(plan.left)} of ${String(sizeOf(all))}`,
      );
  }
  document.destroy();
}
console.log(`tagged ${String(tagged.length)}, not tagged ${String(untagged.length)}:`);
console.log(untagged.join('\n'));
console.log(totals);
const sets = [
  ['the prototype', agreements] as const,
  ['the reader of the product', ofProduct] as const,
];
if (kept !== undefined) console.log('the reader of the product', product);
for (const [who, all] of sets.filter(([, { length }]) => length > 0))
  for (const hasFields of [true, false]) {
    const own = all.filter((page) => page.hasFields === hasFields).map(({ one }) => one);
    console.log(
      `\n${who}: ${String(own.length)} pages ${hasFields ? 'with' : 'without'} form fields`,
    );
    for (const key of Object.keys(own[0] ?? {}) as (keyof Structure)[])
      console.log(
        key,
        own.reduce((sum, one) => sum + one[key], 0),
      );
  }
