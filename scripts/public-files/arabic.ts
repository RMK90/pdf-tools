import { fork } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { bytesSource, createMupdfEngine } from '../../packages/pdf-core/src/node.ts';
import { readers, textsOf, type Texts } from '../spikes/arabic-text/readers.ts';
import { numbersIn, rightNumbers, rightWords, wordsIn } from './arabic-words.ts';

/**
 * Repairs the nine Arabic ones of the public files as a whole, and counts how many words of a paragraph
 * come out right on one page of each, before and after, in three readers (docs/studies/arabic-text.md). It
 * fails when a file has fewer right words after the repair than before, or than when this was written.
 *
 *   node scripts/public-files/arabic.ts [--words]
 *
 * It needs the files of "fetch.ts", the reader in scripts/spikes/arabic-text (see firefox.mjs there) and
 * the paragraphs, which are not in the repository. They were written down from pictures of the pages by a
 * model, and the owner has checked all nine: they are right (S42).
 *
 * Counted twice: words, and numbers with their signs (%, / and -) in the order they are read.
 */
const root = path.resolve(import.meta.dirname, '../..');
const folder = process.env.PUBLIC_FILES ?? path.join(root, 'public-files');
const paragraphs = process.env.ARABIC_WORDS ?? path.join(root, 'arabic-check/s37/ref.json');

/** Right words after the repair on 30 December 2026, in the order of the readers. Raise them, never lower. */
const least: Readonly<Record<string, readonly [number, number, number]>> = {
  constitution: [49, 47, 49],
  WHA75: [41, 22, 40],
  WHA76: [49, 42, 50],
  ca9692ar: [58, 40, 58],
  cb4474ar: [42, 21, 44],
  p1ar: [85, 64, 88],
  'M-618': [53, 53, 53],
  'pub-450': [70, 73, 73],
  'pub-909': [32, 40, 43],
};

/** The same for numbers and signs. */
const leastNumbers: Readonly<Record<string, readonly [number, number, number]>> = {
  constitution: [1, 1, 1],
  WHA75: [2, 11, 7],
  WHA76: [0, 0, 1],
  ca9692ar: [7, 7, 7],
  cb4474ar: [2, 2, 3],
  p1ar: [2, 2, 2],
  'pub-450': [1, 1, 1],
  'pub-909': [1, 1, 1],
};

/** A paragraph and the page it is on, from 0, by a part of the name of its file. */
const wanted = JSON.parse(readFileSync(paragraphs, 'utf8')) as Record<string, [string, number]>;
const names = readdirSync(folder);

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

interface Work {
  readonly line: string;
  readonly examples: readonly string[];
  readonly before: Uint8Array;
  readonly after: Uint8Array;
}

/** Repairs one file as a whole. Each has a process of its own, or the long ones would wait for one another. */
async function repairOne(key: string): Promise<Work> {
  const engine = createMupdfEngine();
  const page = wanted[key]?.[1] ?? 0;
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
  return {
    line: `| ${[key, letters, repairs, fonts, unreadable, size].join(' | ')} |`,
    examples: examples.map((words) => `  ${words.before} > ${words.after}`),
    before: onePage(before, page),
    after: onePage(after, page),
  };
}

const [, , own] = process.argv;
if (process.send !== undefined && own !== undefined) {
  const work = await repairOne(own);
  await new Promise((resolve) => process.send?.(work, resolve));
  process.disconnect?.();
  process.exit();
}

const works = await Promise.all(
  Object.keys(wanted).map(
    (key) =>
      new Promise<Work>((resolve, reject) => {
        const child = fork(import.meta.filename, [key], { serialization: 'advanced' });
        let work: Work | undefined;
        child.on('message', (message) => (work = message as Work));
        child.on('exit', () => {
          if (work === undefined) reject(new Error(`${key} was not repaired`));
          else resolve(work);
        });
      }),
  ),
);
const files = works.flatMap(({ before, after }) => [before, after]);
const lines = works.flatMap(({ line, examples }) =>
  process.argv.includes('--words') ? [line, ...examples] : [line],
);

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
const allNumbers = readers.map(() => [0, 0] as [number, number]);
let numbersInAll = 0;
const numberCells = Object.entries(wanted).map(([key, [paragraph]], at) => {
  const numbers = numbersIn(paragraph);
  numbersInAll += numbers.length;
  const cells = readers.map((reader, column) => {
    const [before, after] = [at * 2, at * 2 + 1].map(
      (one) => rightNumbers(numbers, texts[one]?.[reader] ?? '').right,
    ) as [number, number];
    if (after < before || after < (leastNumbers[key]?.[column] ?? 0)) fell++;
    const sum = allNumbers[column];
    if (sum !== undefined) {
      sum[0] += before;
      sum[1] += after;
    }
    return before === after ? String(after) : `${String(before)} to ${String(after)}`;
  });
  return `| ${key} | ${String(numbers.length)} | ${cells.join(' | ')} |`;
});
const means = sums.map((sum) => sum.map((share) => Math.round(share)).join(' to '));
console.log(`| Mean | ${means.join(' | ')} |\n`);
console.log(
  `| Right numbers and signs | Of | ${readers.join(' | ')} |\n| --- | --- |${' --- |'.repeat(readers.length)}`,
);
console.log(numberCells.join('\n'));
console.log(
  `| All | ${String(numbersInAll)} | ${allNumbers.map((sum) => sum.join(' to ')).join(' | ')} |\n`,
);
console.log(
  '| Whole file | Letters | Repaired | Fonts | Unreadable | Size after |\n| --- | --- | --- | --- | --- | --- |',
);
console.log(lines.join('\n'));
if (fell > 0) {
  console.error(`${String(fell)} counts are lower than they were.`);
  process.exitCode = 1;
}
