import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { bytesSource, createMupdfEngine } from '../../packages/pdf-core/src/node.ts';
import { readers, textsOf, type Texts } from '../spikes/arabic-text/readers.ts';

/**
 * Repairs the nine Arabic ones of the public files as a whole, and counts how many words of a paragraph
 * come out right on one page of each, before and after, in three readers (docs/studies/arabic-text.md). It
 * fails when a file has fewer right words after the repair than before, or than when this was written.
 *
 *   node scripts/public-files/arabic.ts [--words]
 *
 * It needs the files of "fetch.ts", the reader in scripts/spikes/arabic-text (see firefox.mjs there) and
 * the paragraphs, which are not in the repository. They were written down from pictures of the pages by a
 * model. **No person has checked them yet**, so every count here rests on that.
 */
const root = path.resolve(import.meta.dirname, '../..');
const folder = process.env.PUBLIC_FILES ?? path.join(root, 'public-files');
const paragraphs = process.env.ARABIC_WORDS ?? path.join(root, 'arabic-check/s37/ref.json');

/** Right words after the repair on 29 December 2026, in the order of the readers. Raise them, never lower. */
const least: Readonly<Record<string, readonly [number, number, number]>> = {
  constitution: [49, 47, 49],
  WHA75: [26, 5, 26],
  WHA76: [48, 42, 49],
  ca9692ar: [58, 40, 58],
  cb4474ar: [42, 21, 44],
  p1ar: [36, 30, 38],
  'M-618': [53, 53, 53],
  'pub-450': [46, 49, 29],
  'pub-909': [32, 40, 43],
};

/** A paragraph and the page it is on, from 0, by a part of the name of its file. */
const wanted = JSON.parse(readFileSync(paragraphs, 'utf8')) as Record<string, [string, number]>;
const names = readdirSync(folder);

/** As people compare words: without vowel marks, stretching signs and marks for the direction. */
const wordsIn = (text: string): string[] => {
  const plain = text
    .normalize('NFKC')
    .replace(/[\u0640\u00AD\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    // What PDFium gives for a hyphen at the end of a line.
    .replaceAll('\u0002', '')
    .normalize('NFD')
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .normalize('NFC')
    .replaceAll('ی', 'ي')
    .replaceAll('ھ', 'ه');
  return plain.match(/[\p{L}\p{N}\p{M}]+(?:[.,][0-9]+)*/gu) ?? [];
};

const countsOf = (words: readonly string[]) => {
  const counts = new Map<string, number>();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
};
function rightWords(words: readonly string[], text: string): { right: number; missing: string[] } {
  const found = countsOf(wordsIn(text));
  const missing: string[] = [];
  let right = 0;
  for (const [word, often] of countsOf(words)) {
    right += Math.min(often, found.get(word) ?? 0);
    if (!found.has(word)) missing.push(word);
  }
  return { right, missing };
}

/** The page by itself, because the viewer gives the text of all pages as one. */
function onePage(file: Uint8Array, page: number): Uint8Array {
  const document = mupdf.Document.openDocument(file, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  const alone = new mupdf.PDFDocument();
  try {
    alone.graftPage(0, document, page);
    return alone.saveToBuffer('').asUint8Array().slice();
  } finally {
    alone.destroy();
    document.destroy();
  }
}

const engine = createMupdfEngine();
const files: Uint8Array[] = [];
const lines: string[] = [];
for (const [key, [, page]] of Object.entries(wanted)) {
  const name = names.find((one) => one.includes(key)) ?? '';
  const before = new Uint8Array(readFileSync(path.join(folder, name)));
  const id = engine.open(bytesSource(before));
  const { letters, repairs, fonts, unreadable, examples } = engine.arabicReport(id);
  const result = engine.repairArabic(id);
  engine.closeAll();
  if (result.outcome === 'refused') throw new Error(`${key}: ${result.reason}`);
  // Without a repair there is no copy, and people keep their file.
  const after =
    result.outcome === 'done' ? new Uint8Array(await result.file.arrayBuffer()) : before;
  const size = `${((after.length / before.length) * 100).toFixed(1)}%`;
  lines.push(`| ${[key, letters, repairs, fonts, unreadable, size].join(' | ')} |`);
  if (process.argv.includes('--words'))
    lines.push(...examples.map((words) => `  ${words.before} > ${words.after}`));
  files.push(onePage(before, page), onePage(after, page));
}

const texts = await textsOf(files);
let fell = 0;
const sums = readers.map(() => [0, 0] as [number, number]);
console.log(
  `| Right words, in % | ${readers.join(' | ')} |\n| --- |${' --- |'.repeat(readers.length)}`,
);
for (const [at, [key, [paragraph]]] of Object.entries(wanted).entries()) {
  const words = wordsIn(paragraph);
  const both = [texts[at * 2], texts[at * 2 + 1]] as [Texts, Texts];
  const cells = readers.map((reader, column) => {
    const [before, after] = both.map((text) => rightWords(words, text[reader]));
    if (before === undefined || after === undefined) return '';
    if (after.right < before.right || after.right < (least[key]?.[column] ?? 0)) fell++;
    const shares = [before, after].map(({ right }) => Math.round((100 * right) / words.length));
    for (const [step, share] of shares.entries()) {
      const sum = sums[column];
      if (sum !== undefined) sum[step] = (sum[step] ?? 0) + share / Object.keys(wanted).length;
    }
    if (process.argv.includes('--words'))
      console.log(
        `  ${reader}: ${String(after.right)} of ${String(words.length)}, not ${after.missing.join('، ')}`,
      );
    return shares.join(' to ');
  });
  console.log(`| ${key} | ${cells.join(' | ')} |`);
}
const means = sums.map((sum) => sum.map((share) => Math.round(share)).join(' to '));
console.log(`| Mean | ${means.join(' | ')} |\n`);
console.log(
  '| Whole file | Letters | Repaired | Fonts | Unreadable | Size after |\n| --- | --- | --- | --- | --- | --- |',
);
console.log(lines.join('\n'));
console.log('\nThe paragraphs have not been checked by a person yet.');
if (fell > 0) {
  console.error(`${String(fell)} counts are lower than they were.`);
  process.exitCode = 1;
}
