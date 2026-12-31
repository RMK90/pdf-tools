import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fork, spawnSync } from 'node:child_process';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { readOperators, stringBytes } from '../../../packages/pdf-core/src/redact/content.ts';
import { readObjects } from '../../../packages/pdf-core/test/second-reader.ts';
import { changeWord, type Route } from './change.ts';
import { areaOf, judge, opened, pictureOf } from './check.ts';
import { bytesOfFile, listed, own } from './files.ts';
import { linesOf, type PageWord } from './page-words.ts';
import { factsOf, ours, saved } from './try.ts';

/**
 * Changes one word in some files of each kind and keeps the file and a picture of the place before and after,
 * for docs/studies/edit-text.md: spike-files/s44-c/<name>.png, .pdf. A line of the table for each.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/spikes/edit-text/show.ts [part of the name of a case]
 */
interface Case {
  readonly name: string;
  readonly file: string;
  /** From 1. */
  readonly page: number;
  readonly from: string;
  readonly to: string;
  readonly route?: Route;
  /** The whole line in our font, for the look. */
  readonly isLine?: true;
  /** Takes the tables from numbers to letters out first, as in files that bring none. */
  readonly withoutTables?: true;
}

const CASES: readonly Case[] = JSON.parse(
  readFileSync(path.join(import.meta.dirname, 'cases.json'), 'utf8'),
) as Case[];

const ZOOM = 3;

function withoutTables(document: mupdf.PDFDocument): void {
  const count = document.countObjects();
  for (let at = 1; at < count; at++) {
    const one = document.newIndirect(at).resolve();
    if (one.isDictionary() && !one.get('ToUnicode').isNull()) one.delete('ToUnicode');
  }
}

/** The line as if it were one word. */
function asOneWord({ line, text }: PageWord, to: string): { word: PageWord; to: string } {
  const words = line.words.map((word) => word.text);
  const whole = { ...line, words: [] as PageWord[] };
  const word: PageWord = {
    text: words.join(' '),
    letters: line.letters,
    line: whole,
    nth: 0,
    from: line.from,
    to: line.to,
  };
  whole.words.push(word);
  return { word, to: words.map((one) => (one === text ? to : one)).join(' ') };
}

/** Read without the engine, from a copy that is not packed. */
function timesWritten(file: Uint8Array, numbers: readonly number[]): number {
  const document = opened(file);
  const buffer = document.saveToBuffer('garbage,decompress,decrypt');
  const plain = buffer.asUint8Array().slice();
  buffer.destroy();
  document.destroy();
  const wanted = String.fromCharCode(...numbers);
  let times = 0;
  for (const { data } of readObjects(plain)) {
    if (data?.includes('BT') !== true) continue;
    const pieces: string[] = [];
    readOperators(data, (operator, operands) => {
      if (!/^(?:Tj|TJ|'|")$/.test(operator)) return;
      for (const token of operands)
        if (token.kind === 'string' || token.kind === 'hex')
          pieces.push(String.fromCharCode(...stringBytes(data, token)));
    });
    times += pieces.join('').split(wanted).length - 1;
  }
  return times;
}

/** Whether a reader that shares nothing with the engine finds the new word on the page. */
function inXpdf(file: string, page: number, word: string): boolean {
  const { stdout } = spawnSync(
    'pdftotext',
    ['-enc', 'UTF-8', '-f', String(page), '-l', String(page), file, '-'],
    { encoding: 'utf8' },
  );
  return stdout.normalize('NFKC').includes(word);
}

const wanted = process.argv[2] ?? '';
const isOne = process.send !== undefined;
mkdirSync(own, { recursive: true });
const rows: Record<string, unknown> = {};
// Each has a process of its own, since the engine keeps what it took.
if (!isOne) {
  const queue = CASES.filter(({ name }) => name.includes(wanted));
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let one = queue.shift(); one !== undefined; one = queue.shift()) {
        const { name } = one;
        await new Promise((resolve) => {
          const child = fork(import.meta.filename, [name], {
            stdio: ['ignore', 1, 'ignore', 'ipc'],
          });
          child.on('message', (row) => (rows[name] = row));
          child.on('exit', resolve);
        });
      }
    }),
  );
  console.table(
    Object.fromEntries(CASES.flatMap(({ name }) => (name in rows ? [[name, rows[name]]] : []))),
  );
}
for (const one of isOne ? CASES.filter(({ name }) => name === wanted) : []) {
  const file = listed().find(({ name }) => name.includes(one.file));
  if (file === undefined) throw new Error(`There is no ${one.file}`);
  let bytes: Uint8Array = bytesOfFile(file);
  const at = one.page - 1;
  // Where the word stands is looked up while the tables are there: a person sees it, and clicks.
  let place: PageWord | undefined;
  const find = (document: mupdf.PDFDocument) => {
    const facts = factsOf(document, file.language === 'ar');
    const lines = linesOf(document.findPage(at), facts.fonts);
    const words = lines.filter(({ layer }) => layer === 0).flatMap((line) => line.words);
    return { facts, lines, words };
  };
  if (one.withoutTables === true) {
    const document = opened(bytes);
    place = find(document).words.find(({ text }) => text === one.from);
    withoutTables(document);
    bytes = saved(document);
  }
  const document = opened(bytes);
  const { facts, lines, words } = find(document);
  let word = words.find((own) =>
    place === undefined
      ? own.text === one.from
      : Math.abs(own.line.across - place.line.across) < 0.1 &&
        Math.abs(own.from - place.from) < 0.1,
  );
  if (word === undefined) {
    console.log(
      `${one.name}: no such word. ${words
        .map(({ text }) => text)
        .join(' ')
        .slice(0, 1500)}`,
    );
    continue;
  }
  const asked = word;
  let to = one.to;
  if (one.isLine === true) ({ word, to } = asOneWord(word, to));
  const { line: longer } = word;
  const result = changeWord({
    document,
    page: document.findPage(at),
    lines: one.isLine === true ? [longer, ...lines.filter((line) => line !== longer)] : lines,
    word,
    to,
    ours,
    ...facts,
    ...(one.route === undefined ? {} : { route: one.route }),
  });
  if (typeof result === 'string') {
    rows[one.name] = { result };
    continue;
  }
  const after = saved(document);
  writeFileSync(path.join(own, `${one.name}.pdf`), after);
  const [first, second] = [opened(bytes), opened(after)];
  const others = Array.from({ length: Math.min(first.countPages(), 60) }, (_, page) => page).filter(
    (page) => page !== at,
  );
  const verdict = judge(first, second, at, asked, one.to, result, others);
  // The numbers that the old word was written with, in every string of every content of the file.
  const numbers = asked.letters
    .toSorted(
      (a, b) =>
        a.glyph.show.start - b.glyph.show.start ||
        a.glyph.token - b.glyph.token ||
        a.glyph.nth - b.glyph.nth,
    )
    .flatMap(({ glyph: { code, show } }) =>
      show.font.step === 2 ? [code >> 8, code & 255] : [code],
    );
  const [times, left] = [bytes, after].map((file) => timesWritten(file, numbers));
  rows[one.name] = {
    from: one.from,
    to: one.to,
    font: asked.letters[0]?.glyph.show.font.name,
    how: `${result.route}, ${result.fitted}, ${result.alignment}`,
    wider: result.by.toFixed(1),
    text: verdict.isTextRight,
    'in the bytes': `${String(times)} > ${String(left)}`,
    outside: verdict.outside,
    inside: verdict.inside,
    pages: verdict.otherPages,
    Xpdf: inXpdf(path.join(own, `${one.name}.pdf`), one.page, one.to),
  };
  const pictures = [pictureOf(first, at, ZOOM), pictureOf(second, at, ZOOM)];
  const [picture] = pictures;
  if (picture === undefined) continue;
  const room = word.line.size * 3;
  const [x0, y0, x1, y1] = areaOf(result, word, picture.transform, ZOOM, room);
  const [left0, top0] = [Math.max(0, x0), Math.max(0, y0)];
  const width = Math.min(x1, picture.pixmap.getWidth()) - left0;
  const height = Math.min(y1, picture.pixmap.getHeight()) - top0;
  const sheet = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height * 2 + 6], false);
  sheet.clear(200);
  const to3 = sheet.getPixels();
  for (const [nth, { pixmap }] of pictures.entries()) {
    const from3 = pixmap.getPixels();
    for (let y = 0; y < height; y++) {
      const start = (y + top0) * pixmap.getStride() + left0 * 3;
      to3.set(
        from3.subarray(start, start + width * 3),
        (y + nth * (height + 6)) * sheet.getStride(),
      );
    }
  }
  writeFileSync(path.join(own, `${one.name}.png`), sheet.asPNG());
}
if (isOne) process.send?.(rows[wanted], () => process.exit());
