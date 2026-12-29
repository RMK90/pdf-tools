import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { samples } from './files.ts';

/**
 * How many letters of a page each set of options gives through "walk" and through "asJSON".
 * Usage: node scripts/spikes/word/options.ts
 */
const sets = [
  '',
  'paragraph-break',
  'segment',
  'table-hunt',
  'segment,paragraph-break,table-hunt',
  'structured',
];
interface JsonBlock {
  readonly contents?: readonly JsonBlock[];
  readonly lines?: readonly { readonly text: string }[];
}
const inJson = (blocks: readonly JsonBlock[]): number =>
  blocks.reduce(
    (sum, { contents = [], lines = [] }) =>
      sum + inJson(contents) + lines.reduce((own, { text }) => own + inkIn(text), 0),
    0,
  );
const inkIn = (text: string) => Array.from(text.replace(/\s/g, '')).length;

console.log(`page | ${sets.map((set) => set || 'no option').join(' | ')} (walk/JSON)`);
const totals = sets.map(() => ({ walked: 0, json: 0 }));
for (const { name, file, pages } of samples) {
  const document = mupdf.Document.openDocument(readFileSync(file), 'application/pdf');
  for (const page of pages) {
    const cells = sets.map((set, at) => {
      const text = document
        .loadPage(page - 1)
        .toStructuredText(['preserve-whitespace', set].filter(Boolean).join(','));
      let walked = 0;
      text.walk({ onChar: (letter) => (walked += inkIn(letter)) });
      const json = inJson((JSON.parse(text.asJSON()) as { blocks: readonly JsonBlock[] }).blocks);
      text.destroy();
      const total = totals[at];
      if (total !== undefined) {
        total.walked += walked;
        total.json += json;
      }
      return `${String(walked)}/${String(json)}`;
    });
    console.log(`${name} ${String(page)} | ${cells.join(' | ')}`);
  }
}
console.log(
  `all | ${totals.map(({ walked, json }) => `${String(walked)}/${String(json)}`).join(' | ')}`,
);
