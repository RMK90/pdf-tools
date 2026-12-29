import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as mupdf from 'mupdf';
import { PdfBuilder } from '../../../fixtures/builder.ts';
import { layerCases, recognisedAs } from '../../../fixtures/text-layer.ts';
import {
  readPage,
  textOf,
  type RecognisedPage,
  type RecognisedText,
} from '../../../packages/reading/src/index.ts';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';
import { lettersOf } from '../../../packages/pdf-core/src/text/letters.ts';
import { scorePage, tidy } from '../ocr/score.ts';

/**
 * What three readers find in the text layers that we write: PDFium, as in Chrome, pdf.js, as in Firefox,
 * and "pdf-to-text". See docs/tools/text-layer.md, "What readers find".
 *
 *   npm install --ignore-scripts        in scripts/spikes/own-files, for pdf.js
 *   PDFIUM=<python with pypdfium2> node scripts/spikes/text-layer/read.ts <folder for the files>
 *     --study=<folder>     results of the study of recognition, spike-files/ocr/results/standard
 *     --recognised=<folder>  files with one RecognisedText each
 *     --slant=<degrees>    as if the pages of the study had lain crooked in the scanner
 *     --show               prints what each reader gives for the made cases
 */
const [folder = ''] = process.argv.slice(2).filter((one) => !one.startsWith('--'));
if (folder === '') throw new Error('Name a folder for the files');
mkdirSync(folder, { recursive: true });
const option = (name: string) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);

interface Wanted {
  readonly group: string;
  readonly file: string;
  readonly bytes: Uint8Array;
  readonly lines: readonly string[];
}
const engine = createMupdfEngine();
const wanted: Wanted[] = [];
const linesOf = ({ pages }: RecognisedText) =>
  pages.flatMap(({ lines }) => lines.map(({ words }) => words.map(({ text }) => text).join(' ')));

async function keep(group: string, name: string, file: Uint8Array, recognised: RecognisedText) {
  const result = engine.addTextLayer(engine.open(bytesSource(file)), recognised);
  if (result.outcome !== 'done') {
    console.log(`${name}: ${JSON.stringify(result)}`);
    return;
  }
  const bytes = new Uint8Array(await result.file.arrayBuffer());
  const at = path.join(folder, `${name}.pdf`);
  writeFileSync(at, bytes);
  wanted.push({ group, file: at, bytes, lines: linesOf(recognised) });
}
const blank = ({ width, height }: RecognisedPage) => {
  const pdf = new PdfBuilder();
  pdf.addPage({ mediaBox: [0, 0, width, height] });
  return pdf.build();
};

for (const { name, make, recognised, password } of layerCases)
  if (password === undefined && name !== 'mixed-pages')
    await keep(`made: ${name}`, name, make(), recognised);

/** A page as the study kept it: places in pixels of a scan with 200 to an inch, and never turned. */
interface StudyPage {
  readonly lines: readonly {
    readonly baseline: { readonly y0: number };
    readonly words: readonly {
      readonly text: string;
      readonly confidence: number;
      readonly box: readonly [number, number, number, number];
    }[];
  }[];
}
const leaning = Number(option('slant') ?? 0);
function fromStudy({ lines }: StudyPage): RecognisedPage {
  const POINT = 72 / 200;
  const made = lines.flatMap(({ baseline, words }) => {
    const own = words
      .map(({ text, confidence, box: [x0, y0, x1, y1] }) => ({
        text: text.replace(/[\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '').normalize('NFC'),
        box: [x0 * POINT, y0 * POINT, x1 * POINT, y1 * POINT] as const,
        confidence: confidence > 1 ? confidence / 100 : confidence,
      }))
      .filter(({ text }) => text !== '' && !/\s/.test(text));
    if (own.length === 0) return [];
    const box = [
      Math.min(...own.map((word) => word.box[0])),
      Math.min(...own.map((word) => word.box[1])),
      Math.max(...own.map((word) => word.box[2])),
      Math.max(...own.map((word) => word.box[3])),
    ] as const;
    const y = Math.min(Math.max(baseline.y0 * POINT, box[1]), box[3]);
    return [{ box, baseline: y, words: own }];
  });
  const all = made.flatMap(({ words }) => words.map(({ text }) => text)).join(' ');
  const direction = directionOf(all, 'ltr');
  return {
    ...{ page: 0, width: 595.28, height: 841.89, slant: leaning, direction, unread: 0 },
    lines: made.map(({ words, ...line }) => {
      const own = directionOf(words.map(({ text }) => text).join(' '), direction);
      const withDirection = words.map((word) => ({
        ...word,
        direction: directionOf(word.text, 'ltr'),
      }));
      return { ...line, direction: own, words: withDirection };
    }),
  };
}
/** By the more frequent kind of letters. */
function directionOf(text: string, usual: 'ltr' | 'rtl'): 'ltr' | 'rtl' {
  const [arabic = 0, latin = 0] = [/\p{Script=Arabic}/gu, /\p{Script=Latin}/gu].map(
    (letters) => text.match(letters)?.length ?? 0,
  );
  if (arabic + latin === 0) return usual;
  return arabic >= latin ? 'rtl' : 'ltr';
}
const study = option('study');
if (study !== undefined)
  for (const name of readdirSync(study).filter((one) => one.endsWith('-200-clean.json'))) {
    const page = fromStudy(JSON.parse(readFileSync(path.join(study, name), 'utf8')) as StudyPage);
    const group = `study: ${page.direction === 'rtl' ? 'Arabic' : 'English, French'}`;
    await keep(group, `study-${path.basename(name, '.json')}`, blank(page), recognisedAs(page));
  }

const recorded = option('recognised');
if (recorded !== undefined)
  for (const name of readdirSync(recorded).filter((one) => one.endsWith('.json'))) {
    const text = JSON.parse(readFileSync(path.join(recorded, name), 'utf8')) as RecognisedText;
    const [page] = text.pages;
    if (page !== undefined)
      await keep(
        `recorded: ${name}`,
        `recorded-${path.basename(name, '.json')}`,
        blank(page),
        text,
      );
  }

interface PdfJs {
  readonly getDocument: (from: object) => {
    readonly promise: Promise<{
      readonly numPages: number;
      readonly getPage: (page: number) => Promise<{
        readonly getTextContent: () => Promise<{
          readonly items: readonly { readonly str?: string; readonly hasEOL?: boolean }[];
        }>;
      }>;
    }>;
  };
}
// Named in a variable, since only who installed that folder has it.
const spike = process.env.OWN_FILES ?? path.join(import.meta.dirname, '../own-files');
const library = path.join(spike, 'node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const { getDocument } = (await import(pathToFileURL(library).href)) as PdfJs;
async function pdfJs(bytes: Uint8Array): Promise<string> {
  const document = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  let text = '';
  for (let page = 1; page <= document.numPages; page++) {
    const { items } = await (await document.getPage(page)).getTextContent();
    text += items.map(({ str = '', hasEOL }) => str + (hasEOL === true ? '\n' : '')).join('');
    text += '\n';
  }
  return text;
}
function ours(bytes: Uint8Array): string {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  return Array.from({ length: document.countPages() }, (_, at) =>
    textOf(readPage(lettersOf(document.loadPage(at)))),
  ).join('\n');
}
const { stdout, stderr, error } = spawnSync(
  process.env.PDFIUM ?? 'python',
  [path.join(import.meta.dirname, '../own-files/pdfium.py'), ...wanted.map(({ file }) => file)],
  { encoding: 'utf8', maxBuffer: 2 ** 28 },
);
if (error !== undefined || stdout === '') throw error ?? new Error(stderr);
const pdfium = JSON.parse(stdout) as Record<string, string>;

/** Words, numbers and pairs of neighbours, wanted and found. */
type Counts = [number, number, number, number, number, number, number, number];
const totals = new Map<string, Counts>();
for (const { group, file, bytes, lines } of wanted) {
  const texts = {
    PDFium: (pdfium[file] ?? '').replaceAll('\r', ''),
    'pdf.js': await pdfJs(bytes),
    'pdf-to-text': ours(bytes),
  };
  for (const [reader, text] of Object.entries(texts)) {
    const { words, wordsMissing, numbers, numbersMissing } = scorePage(lines, text);
    const whole = ` ${tidy(text)} `;
    const pairs = lines.flatMap((line) => {
      const own = tidy(line).split(' ').filter(Boolean);
      return own.slice(1).map((word, at) => ` ${own[at] ?? ''} ${word} `);
    });
    const held = text.split('\n').map((line) => line.trim());
    const counts: Counts = [
      ...([words, words - wordsMissing, numbers, numbers - numbersMissing] as const),
      ...([pairs.length, pairs.filter((pair) => whole.includes(pair)).length] as const),
      ...([lines.length, lines.filter((line) => held.includes(line)).length] as const),
    ];
    const key = `${group} | ${reader}`;
    const sum = totals.get(key) ?? [0, 0, 0, 0, 0, 0, 0, 0];
    totals.set(key, sum.map((value, at) => value + (counts[at] ?? 0)) as Counts);
    if (process.argv.includes('--show') && group.startsWith('made')) console.log(key, `\n${text}`);
  }
}
const share = (all: number, found: number) =>
  all === 0 ? '-' : `${((100 * found) / all).toFixed(1)}% of ${String(all)}`;
console.log('| Text | Reader | Words | Numbers | Neighbours | Lines exactly |');
console.log('| --- | --- | --- | --- | --- | --- |');
for (const [key, [words, w, numbers, n, pairs, p, lines, l]] of totals)
  console.log(
    `| ${[key, share(words, w), share(numbers, n), share(pairs, p), share(lines, l)].join(' | ')} |`,
  );
