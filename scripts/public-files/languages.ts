import { fork, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { nodeTesseract } from '../../apps/tool-frame/src/recognise/node.ts';
import type { RecogniserLanguage } from '../../apps/tool-frame/src/recognise/languages.ts';
import { DPI } from '../../apps/tool-frame/src/recognise/picture.ts';
import { readPage as recognise } from '../../apps/tool-frame/src/recognise/read-page.ts';
import { BlocksReading } from '../../packages/pdf-core/src/blocks/index.ts';
import { bytesSource, createMupdfEngine } from '../../packages/pdf-core/src/node.ts';
import { lettersOf, namedLettersOf } from '../../packages/pdf-core/src/text/letters.ts';
import { readXlsx } from '../../packages/pdf-core/src/xlsx/read/workbook.ts';
import { readPage, textOf, textOfBlock } from '../../packages/reading/src/index.ts';
import { PdfBuilder } from '../../fixtures/builder.ts';
import { poorScan } from '../spikes/ocr/pictures.mjs';
import { scorePage, tidy } from '../spikes/ocr/score.ts';
import { folder, listed, type Listed } from './languages-fetch.ts';

/**
 * How the tools for text read Spanish, Portuguese, French, German and Italian, on the documents of
 * languages.txt. One table for each part of the study docs/studies/five-languages.md.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/public-files/languages.ts words|numbers|pages|scans|search
 *     [part of a name] [--list] [--save=<file>]
 *
 * words    What becomes of a word that is parted at the end of a line, in PDF to text and in PDF to Word
 * numbers  Cells of PDF to Excel that are numbers, and those with digits that stayed text
 * pages    Recognition of pages drawn from files with text of their own, clean and as a poor scan
 * scans    Recognition of real scans, against paragraphs written from the picture (refs.json there)
 * search   Whether PDFium, as in Chrome, finds the words with accents and with fi, fl or ff in the unseen
 *          text layer that we write over such a page. PDFIUM=<python with pypdfium2>
 *
 * "--list" says what is behind the counts. Nothing is sent anywhere.
 */
const PROCESSES = 4;
const [what = '', ...others] = process.argv.slice(2);
const part = others.find((one) => !one.startsWith('--')) ?? '';
const saveTo = others.find((one) => one.startsWith('--save='))?.slice('--save='.length);
const isList = others.includes('--list');

/** Counts by name, and what is behind them. */
interface Result {
  readonly group: string;
  readonly counts: Record<string, number>;
  readonly notes: readonly string[];
}

const documentOf = (name: string): mupdf.PDFDocument =>
  new mupdf.PDFDocument(new Uint8Array(readFileSync(path.join(folder, `${name}.pdf`))));
const opened = (name: string) => {
  const engine = createMupdfEngine();
  const source = bytesSource(new Uint8Array(readFileSync(path.join(folder, `${name}.pdf`))));
  return { engine, id: engine.open(source) };
};

// Words at the ends of lines

interface Parted {
  readonly stem: string;
  readonly rest: string;
  /** Another hyphen follows, as in "Loir-et-Cher". */
  readonly isLink: boolean;
}
interface FileWords {
  readonly name: string;
  readonly language: string;
  readonly parted: readonly Parted[];
  /** Words that stand whole in a line. */
  readonly whole: readonly string[];
  /** Ends of lines whose hyphen the text does not show. */
  readonly unseen: number;
  /** The blocks for Word, as one text. */
  readonly blocks: string;
  /** Signs that the file gives no letter for, in the text. */
  readonly nameless: number;
}

const MOST_PAGES = 60;
const HYPHEN = /[-\u2010\u00AD]$/;
const LETTERS = String.raw`[\p{L}\p{M}'’]`;
const LAST_WORD = new RegExp(String.raw`(?:${LETTERS}|(?<=${LETTERS})-(?=${LETTERS}))+$`, 'u');
const FIRST_WORD = new RegExp(String.raw`^${LETTERS}+`, 'u');

/** The parted words come from the lines of the file itself, so no rule of ours has a say in which they are. */
function wordsIn({ name, language }: Listed): FileWords {
  const document = documentOf(name);
  const parted: Parted[] = [];
  const whole = new Set<string>();
  let [unseen, nameless] = [0, 0];
  for (let at = 0; at < Math.min(document.countPages(), MOST_PAGES); at++) {
    const page = document.loadPage(at);
    const lines: string[] = [];
    // Letters that stand on their side come one to a line.
    for (const { text, isFirst } of namedLettersOf(mupdf, page).filter(({ turn }) => turn === 0)) {
      if (isFirst || lines.length === 0) lines.push('');
      lines.push(`${lines.pop() ?? ''}${text.normalize('NFKC').replace('\u00A0', ' ')}`);
    }
    const shown = textOf(readPage(namedLettersOf(mupdf, page)));
    nameless += shown.match(/\uFFFD/g)?.length ?? 0;
    for (const [nth, own] of lines.entries()) {
      const line = isInPieces(own) ? '' : own.trim();
      const next = lines[nth + 1]?.trim() ?? '';
      const [stem = ''] = HYPHEN.test(line) ? (LAST_WORD.exec(line.slice(0, -1)) ?? []) : [];
      const [rest = ''] = FIRST_WORD.exec(next) ?? [];
      const words = line.split(/\s+/);
      if (nth > 0 && HYPHEN.test(lines[nth - 1]?.trim() ?? '')) words.shift();
      if (HYPHEN.test(line)) words.pop();
      for (const word of words) whole.add(bare(word));
      if (stem === '' || rest === '') continue;
      parted.push({ stem, rest, isLink: next.charAt(rest.length) === '-' });
      if (!new RegExp(String.raw`${escaped(stem)}[-\u2010]$`, 'mu').test(shown)) unseen++;
    }
    page.destroy();
  }
  const reading = new BlocksReading(mupdf, () => documentOf(name), {
    withoutPictures: true,
  });
  reading.repair(() => undefined);
  while (reading.next < Math.min(reading.count, MOST_PAGES)) reading.step();
  const blocks = reading
    .end()
    .pages.flatMap(({ sections }) => sections.flatMap((one) => one.blocks.map(textOfBlock)))
    .join('\n');
  return { name, language, parted, whole: [...whole], unseen, nameless, blocks };
}

/** "G e wi c ht u n g": the engine sees room within the words, so the line says nothing of them. */
function isInPieces(line: string): boolean {
  const words = line.split(/\s+/).filter((word) => /^\p{L}+$/u.test(word));
  return words.length > 5 && words.filter(({ length }) => length === 1).length * 3 > words.length;
}
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
const bare = (word: string) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLowerCase();

const AND = new Set(['und', 'oder', 'bzw', 'sowie', 'y', 'e', 'o', 'u', 'et', 'ou', 'ed']);

/**
 * What a parted word is, said by the other lines of all files in its language: the word stands there whole,
 * or with a hyphen. Undefined where neither does.
 */
function wanted({ stem, rest, isLink }: Parted, known: ReadonlySet<string>): string | undefined {
  if (AND.has(rest)) return isLink ? `${stem}-${rest}` : `${stem}- ${rest}`;
  const [joined, kept] = [`${stem}${rest}`, `${stem}-${rest}`];
  const [isJoined, isKept] = [joined, kept].map((one) => known.has(bare(one)));
  if (isJoined === isKept) return undefined;
  return isJoined === true ? joined : kept;
}

function wordCounts(files: readonly FileWords[]): Result[] {
  return files.map(({ name, language, parted, blocks, unseen, nameless }) => {
    const known = new Set(
      files.filter((one) => one.language === language).flatMap(({ whole }) => whole),
    );
    const notes: string[] = [];
    let [right, wrong, open] = [0, 0, 0];
    const has = (word: string) =>
      new RegExp(String.raw`(?<!\p{L})${escaped(word)}(?!\p{L})`, 'u').test(blocks);
    for (const own of parted) {
      const word = wanted(own, known);
      const { stem, rest } = own;
      if (word === undefined) {
        open++;
        const forms = [`${stem}${rest}`, `${stem}-${rest}`, `${stem}- ${rest}`, `${stem} ${rest}`];
        notes.push(`open: ${forms.find(has) ?? `(${stem}|${rest})`}`);
      } else if (has(word)) right++;
      else {
        wrong++;
        notes.push(`wrong: ${word}`);
      }
    }
    return {
      group: `${language} ${name}`,
      counts: {
        parted: parted.length,
        'hyphen not in text': unseen,
        'known word': right + wrong,
        'right in Word': right,
        'wrong in Word': wrong,
        'not known': open,
        'signs without letter': nameless,
      },
      notes,
    };
  });
}

// Numbers in Excel

async function numbersIn({ name, language }: Listed): Promise<Result> {
  const { engine, id } = opened(name);
  const made = await engine.toExcel(id, { what: 'tables', name: '{page}' });
  let [numbers, dates, texts, signed, spaced, months] = [0, 0, 0, 0, 0, 0];
  const notes: string[] = [];
  if (made.outcome === 'done')
    for (const sheet of await readXlsx(made.file))
      for (const [place, cell] of sheet.cells) {
        if (cell.kind === 'number') {
          if (/[dy]/.test(cell.format.replace(/"[^"]*"/g, ''))) dates++;
          else numbers++;
          continue;
        }
        if (cell.kind !== 'text' || !/\d/.test(cell.text) || sheet.bold.has(place)) continue;
        if (/\p{L}{4}/u.test(cell.text) && !DATE.test(cell.text)) continue;
        texts++;
        const kind = SIGNED.test(cell.text)
          ? 'sign apart'
          : SPACED.test(cell.text)
            ? 'thousands'
            : DATE.test(cell.text)
              ? 'month as a word'
              : 'other';
        if (kind === 'sign apart') signed++;
        if (kind === 'thousands') spaced++;
        if (kind === 'month as a word') months++;
        notes.push(`${kind}: ${sheet.name} ${place} ${JSON.stringify(cell.text.slice(0, 60))}`);
      }
  return {
    group: `${language} ${name}`,
    counts: {
      numbers,
      dates,
      'with digits, text': texts,
      'of them: sign apart': signed,
      'thousands with a space': spaced,
      'month as a word': months,
    },
    notes,
  };
}
const SIGNED = /^[-+\u2212\u2013\u2014]\s+\d[\d.,\s]*%?$/;
const SPACED = /^\d{1,3}(?:\s\d{3})+(?:,\d+)?$/;
const DATE = /^\d{1,2}(?:\.|º|er)?\s(?:de\s)?\p{L}{3,10}\.?\s(?:de\s)?\d{4}$/u;

// Recognition

/** Two pages of each file, evenly spread among those with enough text. */
function pagesOf(document: mupdf.Document): number[] {
  const full = Array.from({ length: document.countPages() }, (_, at) => at).filter((at) => {
    const page = document.loadPage(at);
    const letters = lettersOf(page).filter(({ text }) => /\p{L}/u.test(text));
    page.destroy();
    // Text that stands on its side is drawn as a table is, and recognition reads it another way round.
    return letters.length > 800 && letters.every(({ turn }) => turn === 0);
  });
  const picked = [1 / 3, 2 / 3].map((share) => full[Math.floor(share * full.length)] ?? -1);
  return [...new Set(picked)].filter((at) => at >= 0);
}

const SPECIAL = /[^\p{ASCII}\p{N}\p{P}\p{S}]/u;

/** Words with a letter that English does not have. */
function specials(lines: readonly string[], read: string) {
  const left = new Map<string, number>();
  for (const word of tidy(read).split(' ')) left.set(word, (left.get(word) ?? 0) + 1);
  const all = tidy(lines.join(' '))
    .split(' ')
    .filter((word) => SPECIAL.test(word));
  const missing = all.filter((word) => {
    const count = left.get(word) ?? 0;
    left.set(word, count - 1);
    return count <= 0;
  });
  const others = [...left].flatMap(([word, count]) => (count > 0 && word !== '' ? [word] : []));
  /** What was read in its place, if anything is like it. */
  const named = missing.map((word) => {
    const near = others
      .map((own) => [own, distance(word, own)] as const)
      .filter(([, apart]) => apart <= Math.max(1, word.length / 3))
      .sort(([, a], [, b]) => a - b)[0];
    return near === undefined ? word : `${word}>${near[0]}`;
  });
  return { count: all.length, missing: named };
}

/** How many letters have to change to make one word of another. */
function distance(from: string, to: string): number {
  let row = Array.from({ length: to.length + 1 }, (_, at) => at);
  for (const [nth, letter] of Array.from(from).entries()) {
    const next = [nth + 1];
    for (const [at, other] of Array.from(to).entries())
      next.push(
        Math.min(
          (next[at] ?? 0) + 1,
          (row[at + 1] ?? 0) + 1,
          (row[at] ?? 0) + (letter === other ? 0 : 1),
        ),
      );
    row = next;
  }
  return row[to.length] ?? 0;
}

const engines = new Map<string, Awaited<ReturnType<typeof nodeTesseract>>>();
async function recognisedFrom(page: mupdf.Page, language: string, state: 'clean' | 'poor') {
  const engine = engines.get(language) ?? (await nodeTesseract([language as RecogniserLanguage]));
  engines.set(language, engine);
  const [left, top, right, bottom] = page.getBounds();
  return recognise(
    engine,
    { page: 0, size: [right - left, bottom - top], drawn: drawn(page, state) },
    language,
  );
}
async function readPicture(...of: Parameters<typeof recognisedFrom>): Promise<string> {
  const { lines } = await recognisedFrom(...of);
  return lines.map(({ words }) => words.map(({ text }) => text).join(' ')).join('\n');
}

/** In colour, or grey, made worse and packed as a JPG, as in the study of S38. */
function drawn(page: mupdf.Page, state: 'clean' | 'poor') {
  const isClean = state === 'clean';
  const scale = mupdf.Matrix.scale(DPI / 72, DPI / 72);
  const space = isClean ? mupdf.ColorSpace.DeviceRGB : mupdf.ColorSpace.DeviceGray;
  let pixmap = page.toPixmap(scale, space, false);
  const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
  if (!isClean) {
    const [stride, own] = [pixmap.getStride(), pixmap.getPixels()];
    const data = new Float32Array(width * height);
    for (let y = 0; y < height; y++)
      data.set(own.subarray(y * stride, y * stride + width), y * width);
    const worse = poorScan({ width, height, data }, DPI).data;
    for (let y = 0; y < height; y++)
      own.set(worse.subarray(y * width, (y + 1) * width), y * stride);
    pixmap = new mupdf.Image(pixmap.asJPEG(50, false))
      .toPixmap()
      .convertToColorSpace(mupdf.ColorSpace.DeviceRGB, false);
  }
  const [stride, from] = [pixmap.getStride(), pixmap.getPixels()];
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let colour = 0; colour < 3; colour++)
        pixels[(y * width + x) * 4 + colour] = from[y * stride + x * 3 + colour] ?? 255;
  pixmap.destroy();
  return { width, height, pixels };
}

function scored(group: string, lines: readonly string[], read: string, name: string): Result {
  const score = scorePage(lines, read);
  const { count, missing } = specials(lines, read);
  return {
    group,
    counts: {
      pages: 1,
      letters: score.letters,
      'letters wrong': score.letterErrors,
      words: score.words,
      'words missing': score.wordsMissing,
      special: count,
      'special missing': missing.length,
      numbers: score.numbers,
      'numbers missing': score.numbersMissing,
      'signs of joined letters': read.match(/[\uFB00-\uFB06\u0132\u0133\u017F]/g)?.length ?? 0,
    },
    notes: [`${name}: ${missing.join(' ')}`],
  };
}

async function pagesIn({ name, language }: Listed): Promise<Result[]> {
  const document = documentOf(name);
  const results: Result[] = [];
  for (const at of pagesOf(document)) {
    const page = document.loadPage(at);
    const lines = textOf(readPage(namedLettersOf(mupdf, page))).split('\n');
    for (const state of ['clean', 'poor'] as const) {
      const read = await readPicture(page, language, state);
      if (saveTo !== undefined)
        writeFileSync(`${saveTo}-${name}-${String(at + 1)}-${state}.txt`, read);
      results.push(scored(`${language} ${state}`, lines, read, `${name} ${String(at + 1)}`));
    }
    page.destroy();
  }
  return results;
}

/** By name: the page, counted from 1, and some of its lines as a person sees them. */
type References = Record<string, { readonly page: number; readonly lines: readonly string[] }>;

async function scansIn({ name, language }: Listed): Promise<Result[]> {
  const file = path.join(folder, 'refs.json');
  if (!existsSync(file)) throw new Error('There is no refs.json');
  const own = (JSON.parse(readFileSync(file, 'utf8')) as References)[name];
  if (own === undefined) return [];
  const page = documentOf(name).loadPage(own.page - 1);
  const layer = textOf(readPage(namedLettersOf(mupdf, page)));
  const read = await readPicture(page, language, 'clean');
  if (saveTo !== undefined) writeFileSync(`${saveTo}-${name}.txt`, read);
  return [
    scored(`${language} ${name}, read by us`, own.lines, read, name),
    scored(`${language} ${name}, layer of the file`, own.lines, layer, name),
  ];
}

const JOINED = /ff|fi|fl/;

async function searchIn({ name, language }: Listed): Promise<Result[]> {
  const document = documentOf(name);
  const own = mkdtempSync(path.join(tmpdir(), 'languages-'));
  try {
    const results: Result[] = [];
    for (const at of pagesOf(document)) {
      const read = await recognisedFrom(document.loadPage(at), language, 'clean');
      const blank = new PdfBuilder();
      blank.addPage({ mediaBox: [0, 0, read.width, read.height] });
      const engine = createMupdfEngine();
      const made = engine.addTextLayer(engine.open(bytesSource(blank.build())), {
        languages: [language],
        pages: [{ ...read, page: 0 }],
      });
      if (made.outcome !== 'done') throw new Error(made.outcome);
      const file = path.join(own, `${String(at)}.pdf`);
      writeFileSync(file, new Uint8Array(await made.file.arrayBuffer()));
      const script = path.join(import.meta.dirname, '../spikes/own-files/pdfium.py');
      const { stdout, stderr } = spawnSync(process.env.PDFIUM ?? 'python', ['-I', script, file], {
        encoding: 'utf8',
        maxBuffer: 2 ** 28,
      });
      if (stdout === '') throw new Error(stderr);
      const found = Object.values(JSON.parse(stdout) as Record<string, string>).join('\n');
      // PDFium joins a word that is parted at the end of a line, and leaves out its hyphen.
      const words = read.lines.flatMap((line) =>
        line.words.map(({ text }) => text.replace(/-$/, '')),
      );
      const [special, joined] = [SPECIAL, JOINED].map((kind) =>
        words.filter((one) => kind.test(one)),
      );
      const lost = (all: readonly string[] = []) => all.filter((word) => !found.includes(word));
      results.push({
        group: language,
        counts: {
          'words with accents': special?.length ?? 0,
          'not found': lost(special).length,
          'words with ff, fi, fl': joined?.length ?? 0,
          'these not found': lost(joined).length,
        },
        notes: [`${name} ${String(at + 1)}: ${[...lost(special), ...lost(joined)].join(' ')}`],
      });
    }
    return results;
  } finally {
    rmSync(own, { recursive: true });
  }
}

// Each file has a process of its own.

const works: Readonly<Record<string, (one: Listed) => unknown>> = {
  words: wordsIn,
  numbers: numbersIn,
  pages: pagesIn,
  scans: scansIn,
  search: searchIn,
};
const KINDS: Readonly<Record<string, readonly string[]>> = {
  pages: ['text'],
  scans: ['scan'],
  search: ['text'],
};

const work = works[what];
if (work === undefined) throw new Error('Say words, numbers, pages, scans or search');
if (process.send !== undefined) {
  process.on('message', (one: Listed) => {
    void Promise.resolve(work(one)).then((result) => process.send?.({ name: one.name, result }));
  });
} else {
  const files = (await listed()).filter(
    ({ name, kind }) =>
      name.includes(part) &&
      (KINDS[what]?.includes(kind) ?? true) &&
      existsSync(path.join(folder, `${name}.pdf`)),
  );
  const found: { name: string; result: unknown }[] = [];
  const queue = [...files];
  await Promise.all(
    Array.from({ length: PROCESSES }, async () => {
      for (let one = queue.shift(); one !== undefined; one = queue.shift()) {
        const own = one;
        await new Promise<void>((resolve) => {
          const child = fork(import.meta.filename, process.argv.slice(2), { stdio: 'pipe' });
          child.on('message', (result: { name: string; result: unknown }) => {
            found.push(result);
            child.kill();
          });
          child.on('exit', () => {
            if (!found.some(({ name }) => name === own.name))
              console.log(`failed: ${own.name}\n${said.slice(-1500)}`);
            resolve();
          });
          child.stdout?.resume();
          let said = '';
          child.stderr?.on('data', (piece: Buffer) => {
            said += piece.toString();
          });
          child.send(own);
        });
      }
    }),
  );
  found.sort((a, b) => a.name.localeCompare(b.name));
  const results =
    what === 'words'
      ? wordCounts(found.map(({ result }) => result as FileWords))
      : found.flatMap(({ result }) => result as Result | Result[]);
  show(results);
  if (isList)
    for (const { group, notes } of results)
      for (const note of notes) console.log(`${group}  ${note}`);
  if (saveTo !== undefined) writeFileSync(`${saveTo}.json`, JSON.stringify(results));
}

/** Every group, and each language as a whole. */
function show(results: readonly Result[]): void {
  const table = (groups: Iterable<readonly [string, readonly Result[]]>) => {
    console.table(
      Object.fromEntries(
        [...groups].map(([group, own]) => [
          group,
          Object.fromEntries(
            Object.keys(own[0]?.counts ?? {}).map((key) => [
              key,
              own.reduce((sum, { counts }) => sum + (counts[key] ?? 0), 0),
            ]),
          ),
        ]),
      ),
    );
  };
  const groups = Map.groupBy(results, ({ group }) => group);
  table(groups);
  if (what !== 'pages' && what !== 'search')
    table(Map.groupBy(results, ({ group }) => group.slice(0, 2)));
}
