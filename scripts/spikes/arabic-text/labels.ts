import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';
import {
  edited,
  nameOf,
  numberOf,
  readOperators,
  stringBytes,
  type Edit,
} from '../../../packages/pdf-core/src/redact/content.ts';
import { widthOf } from '../../../packages/pdf-core/src/redact/fonts.ts';
import { bytesOf, contentOf } from '../../../packages/pdf-core/src/redact/walk.ts';
import { readTable } from '../../../packages/pdf-core/src/repair-arabic/table.ts';
import { rightWords, wordsIn } from '../../public-files/arabic-words.ts';
import { inOurs, readers, textsOf } from './readers.ts';

/**
 * One try, no tool: does a label for copying ("ActualText") cure letters apart and the order of a line?
 * It labels one page of WIPO 909 and counts right words in the three readers, see "Labels for copying" in
 * docs/studies/arabic-text.md. The label holds what the page writes, in the order the file gives, and
 * nothing that was guessed.
 *
 *   node scripts/spikes/arabic-text/labels.ts
 */
const root = path.resolve(import.meta.dirname, '../../..');
const folder = process.env.PUBLIC_FILES ?? path.join(root, 'public-files');
const paragraphs = process.env.ARABIC_WORDS ?? path.join(root, 'arabic-check/s37/ref.json');
const KEY = 'pub-909';

const wanted = JSON.parse(readFileSync(paragraphs, 'utf8')) as Record<string, [string, number]>;
const [paragraph, page] = wanted[KEY] ?? ['', 0];
const name = readdirSync(folder).find((one) => one.includes(KEY)) ?? '';
const file = new Uint8Array(readFileSync(path.join(folder, name)));

function opened(bytes: Uint8Array): mupdf.PDFDocument {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  return document;
}
function onePage(bytes: Uint8Array): Uint8Array {
  const alone = new mupdf.PDFDocument();
  alone.graftPage(0, opened(bytes), page);
  return alone.saveToBuffer('').asUint8Array().slice();
}

interface Shown {
  readonly start: number;
  readonly end: number;
  readonly text: string;
  /** Written from the left, last letter first, as all of this page but what is marked "ReversedChars". */
  readonly isReversed: boolean;
}
const textOf = (pieces: readonly Shown[]) =>
  (pieces[0]?.isReversed === true ? pieces.toReversed() : pieces).map(({ text }) => text).join('');

/** Everything the page writes, in lines. A line ends where the pen moves up or down, or a mark begins. */
function linesOf(document: mupdf.PDFDocument): Shown[][] {
  const page = document.findPage(0);
  const content = contentOf(page);
  const lines: Shown[][] = [[]];
  const marks: boolean[] = [];
  let lettersOf: (bytes: readonly number[]) => string[] = () => [];
  readOperators(content, (operator, operands, start, end) => {
    const [first, second] = operands;
    if (operator === 'Tf' && first !== undefined) {
      const font = page.getInheritable('Resources').get('Font', nameOf(content, first));
      const size = widthOf(font) ?? 1;
      const table = font.get('ToUnicode');
      const letters = table.isStream() ? readTable(bytesOf(table), size) : undefined;
      lettersOf = (bytes) => {
        const all: string[] = [];
        for (let at = 0; at < bytes.length; at += size) {
          const code =
            size === 1 ? (bytes[at] ?? 0) : (bytes[at] ?? 0) * 256 + (bytes[at + 1] ?? 0);
          all.push(letters?.get(code) ?? (size === 1 ? String.fromCharCode(code) : ''));
        }
        return all;
      };
    }
    if (operator === 'BDC' || operator === 'BMC')
      marks.push(first !== undefined && nameOf(content, first) === 'ReversedChars');
    if (operator === 'EMC') marks.pop();
    const isMove = ['Td', 'TD'].includes(operator) && numberOf(content, second) !== 0;
    if (isMove || ['Tm', 'T*', 'BT', 'ET', 'BDC', 'BMC', 'EMC'].includes(operator)) lines.push([]);
    if (operator !== 'Tj' && operator !== 'TJ') return;
    const strings = operands.filter(({ kind }) => kind === 'string' || kind === 'hex');
    const isReversed = !marks.includes(true);
    const letters = strings.flatMap((token) => lettersOf(stringBytes(content, token)));
    if (isReversed) letters.reverse();
    // Shapes and single signs as letters: a label is for reading, and nothing turns it round.
    lines.at(-1)?.push({ start, end, text: letters.join('').normalize('NFKC'), isReversed });
  });
  return lines.filter((line) => line.length > 0);
}

const isArabic = (text: string) => /[\u0600-\u06FF]/.test(text);
const hex = (text: string) =>
  Array.from({ length: text.length }, (_, at) =>
    text.charCodeAt(at).toString(16).padStart(4, '0'),
  ).join('');

/** Pieces up to a written space are one word. */
const wordsOfLine = (line: readonly Shown[]): Shown[][] =>
  line.reduce<Shown[][]>(
    (all, piece) => {
      if (piece.text.trim() === '') all.push([]);
      else all.at(-1)?.push(piece);
      return all;
    },
    [[]],
  );

/**
 * The same letters with the spaces that our own reader finds, from the places of the letters. That is a
 * judgement and no fact of the file. Undefined where the reader has the letters in another order.
 */
function spacedAsOurs(text: string, ours: string): string | undefined {
  const isRead = /[\p{L}\p{N}]/u;
  const plain = Array.from(ours, (letter, at) => ({ letter, at })).filter(({ letter }) =>
    isRead.test(letter),
  );
  const own = Array.from(text).filter((letter) => isRead.test(letter));
  const from = plain
    .map(({ letter }) => letter)
    .join('')
    .indexOf(own.join(''));
  const [first, last] = [plain[from], plain[from + own.length - 1]];
  return first && last && ours.slice(first.at, last.at + 1).replace(/\s+/g, ' ');
}

type Way =
  'piece' | 'word' | 'line' | 'line, spaced as ours' | 'line, spaced as ours, last letter first';
/** The page with a label around everything of one kind that has Arabic letters. */
function labelled(bytes: Uint8Array, by: Way, says?: string): Uint8Array {
  const document = opened(bytes);
  const lines = linesOf(document);
  const ours = inOurs(bytes).normalize('NFKC');
  const parts =
    by === 'piece'
      ? lines.flat().map((piece) => [piece])
      : by === 'word'
        ? lines.flatMap(wordsOfLine).filter((word) => word.length > 0)
        : lines;
  const edits: Edit[] = parts.flatMap((part) => {
    const own = textOf(part);
    const spaced = by.includes('ours') ? spacedAsOurs(own, ours) : own;
    if (spaced === undefined) return [];
    const text = by.includes('last') ? Array.from(spaced).reverse().join('') : spaced;
    const [start, end] = [part[0]?.start ?? 0, part.at(-1)?.end ?? 0];
    if (!isArabic(text)) return [];
    return [
      { start, end: start, text: `/Span <</ActualText <feff${hex(says ?? text)}>>> BDC\n` },
      { start: end, end, text: '\nEMC' },
    ];
  });
  const leaf = document.findPage(0);
  leaf.put('Contents', document.addStream(edited(contentOf(leaf), edits), {}));
  if (says === undefined) console.log(`${by}: ${String(edits.length / 2)} labels`);
  return document.saveToBuffer('').asUint8Array().slice();
}

/** A label must change nothing of the look. */
function look(bytes: Uint8Array): string {
  const picture = opened(bytes)
    .loadPage(0)
    .toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceRGB);
  return Buffer.from(picture.getPixels()).toString('base64');
}

const engine = createMupdfEngine();
const result = engine.repairArabic(engine.open(bytesSource(file)));
if (result.outcome !== 'done') throw new Error(result.outcome);
const before = onePage(file);
const after = onePage(new Uint8Array(await result.file.arrayBuffer()));
const pages: readonly (readonly [string, Uint8Array])[] = [
  ['The file', before],
  ['Repaired', after],
  ...(
    [
      'piece',
      'word',
      'line',
      'line, spaced as ours',
      'line, spaced as ours, last letter first',
    ] as const
  ).map((way) => [`Repaired, a label for each ${way}`, labelled(after, way)] as const),
];
const looks = new Set(pages.map(([, bytes]) => look(bytes)));
const words = wordsIn(paragraph);
const texts = await textsOf(pages.map(([, bytes]) => bytes));
console.log(`| Right words of ${String(words.length)}, in % | ${readers.join(' | ')} |`);
console.log(`| --- |${' --- |'.repeat(readers.length)}`);
for (const [at, [title]] of pages.entries()) {
  const cells = readers.map((reader) => {
    const { right, missing } = rightWords(words, texts[at]?.[reader] ?? '');
    if (process.argv.includes('--words')) console.log(`  ${reader}: not ${missing.join('، ')}`);
    return String(Math.round((100 * right) / words.length));
  });
  console.log(`| ${title} | ${cells.join(' | ')} |`);
}
// Which reader reads labels at all: every one says something that stands nowhere on the page.
const [marked] = await textsOf([labelled(after, 'line', 'LABEL')]);
for (const reader of readers)
  console.log(`${reader} reads labels: ${String(marked?.[reader].includes('LABEL'))}`);
console.log(looks.size === 1 ? 'All look the same.' : 'They look different.');
console.log('The paragraph has not been checked by a person yet.');
