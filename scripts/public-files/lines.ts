import { fork } from 'node:child_process';
import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { EngineError } from '../../packages/pdf-core/src/engine.ts';
import type { OwnFontFiles } from '../../packages/pdf-core/src/lines/own-fonts.ts';
import { PdfLines } from '../../packages/pdf-core/src/lines/pdf-lines.ts';
import type { LineChange, TextLine } from '../../packages/pdf-core/src/lines/report.ts';
import { fontFiles, lineFontFiles } from '../../packages/pdf-core/src/text/font-files.ts';
import { mapLineFonts } from '../../packages/pdf-core/src/text/line-font-set.ts';
import { officeTexts } from '../../fixtures/letters-invoices.ts';
import { inFonts } from '../../fixtures/office.ts';
import { bytesOfFile, listed, type Listed } from '../spikes/edit-text/files.ts';

/**
 * How often a line of a real file can be changed, and why not (docs/tools/edit-pdf-line.md).
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/public-files/lines.ts [part of a name] [--list]
 *   node scripts/public-files/lines.ts --made [--list] [--fonts=<usual .ttf>,<bold .ttf>]
 *
 * Of the public files, six pages each and some lines of each page are changed as people change them: a figure,
 * a wrong letter, a word for another one of about its length, a word more and a word less. The words come from
 * the page. Every change goes through the checks of the tool, so "not as promised" has to be 0. "--made" does
 * the changes that people make in letters and invoices, whose fonts hold few letters. They are set in Noto Sans,
 * which is one of ours as well, so its figure flatters: "--fonts" sets them in others, such as those of Windows,
 * and nothing of them is kept. "in ours" is a line that is set in a font of ours. Run it after a change of
 * packages/pdf-core/src/lines. About a minute.
 */
const PROCESSES = 4;
const PAGES = 6;
const LINES = 10;
const others = process.argv.slice(2);
const isList = others.includes('--list');
const part = others.find((one) => !one.startsWith('--')) ?? '';

const wishes = ['figure', 'letter', 'word', 'word more', 'word less'] as const;
type Wish = (typeof wishes)[number];
const outcomes = ['fits', 'in ours', 'missing', 'too-long', 'unsure', 'not as promised'] as const;
interface Result {
  readonly name: string;
  readonly set: string;
  readonly lines: Record<'all' | 'open' | 'font' | 'script' | 'turned', number>;
  readonly tries: { readonly wish: Wish; readonly outcome: string; readonly note: string }[];
}

const opened = (bytes: Uint8Array) => new mupdf.PDFDocument(bytes);

/** Ours, as the tool has them once they have all arrived. */
const textFont = (title: string, file: string) => ({
  ...{ font: new mupdf.Font(title, readFileSync(file)), title, stem: 80 },
});
const own: OwnFontFiles = {
  text: {
    latin: textFont('NotoSans-Regular', fontFiles.latin),
    latinBold: textFont('NotoSans-Bold', fontFiles.latinBold),
  },
  lines: mapLineFonts(lineFontFiles, (file) => new Uint8Array(readFileSync(file))),
};
const linesIn = (document: mupdf.PDFDocument) => new PdfLines(mupdf, document, () => own);

/** What a person could want to write instead, with words of the page. */
function wished(
  wish: Wish,
  text: string,
  words: readonly string[],
  seed: number,
): string | undefined {
  const own = text.split(' ');
  const longest = own.toSorted((a, b) => b.length - a.length)[0] ?? '';
  const pick = (list: readonly string[]) => list[seed % Math.max(1, list.length)];
  switch (wish) {
    case 'figure': {
      const [digit] = /\d/.exec(text) ?? [];
      return digit === undefined
        ? undefined
        : text.replace(digit, String((Number(digit) + 3) % 10));
    }
    case 'letter': {
      const at = Math.floor(longest.length / 2);
      if (longest.length < 4) return undefined;
      return text.replace(longest, `${longest.slice(0, at)}e${longest.slice(at + 1)}`);
    }
    case 'word': {
      const other = pick(
        words.filter((one) => one !== longest && Math.abs(one.length - longest.length) <= 1),
      );
      return longest.length < 4 || other === undefined ? undefined : text.replace(longest, other);
    }
    case 'word more': {
      const other = pick(words.filter((one) => one.length >= 2 && one.length <= 4));
      return own.length < 3 || other === undefined
        ? undefined
        : [...own.slice(0, 2), other, ...own.slice(2)].join(' ');
    }
    case 'word less':
      return own.length < 4 ? undefined : [...own.slice(0, 1), ...own.slice(2)].join(' ');
  }
}

function outcomeOf(
  lines: PdfLines,
  bytes: Uint8Array,
  change: LineChange,
): { readonly outcome: string; readonly note: string } {
  const tried = lines.tryLine(change);
  if (tried.outcome === 'missing') return { outcome: 'missing', note: tried.letters.join('') };
  if (tried.outcome === 'too-long') return { outcome: 'too-long', note: String(tried.fitting) };
  if (tried.outcome === 'unsure') return { outcome: 'unsure', note: '' };
  const copy = opened(bytes);
  try {
    const inOurs = tried.ours?.fonts;
    const kept = { ...change, ...(inOurs && { inOurs }) };
    lines.change(copy, [kept]);
    // As the tool does with the finished file.
    const after = opened(copy.saveToBuffer('garbage').asUint8Array().slice());
    const { page } = change;
    const isAsPromised = lines.isAsPromised(after, [{ page, from: page, changes: [kept] }]);
    after.destroy();
    if (!isAsPromised) return { outcome: 'not as promised', note: 'in the file' };
    return {
      outcome: inOurs !== undefined ? 'in ours' : 'fits',
      note: tried.ours?.letters.join('') ?? '',
    };
  } catch (error) {
    if (!(error instanceof EngineError)) throw error;
    return { outcome: 'not as promised', note: '' };
  } finally {
    copy.destroy();
  }
}

function lookAt(file: Listed): Result {
  const bytes = bytesOfFile(file);
  const document = opened(bytes);
  const lines = linesIn(document);
  const count = document.countPages();
  const result: Result = {
    name: file.name,
    set: file.set,
    lines: { all: 0, open: 0, font: 0, script: 0, turned: 0 },
    tries: [],
  };
  const pages = new Set(
    Array.from({ length: PAGES }, (_, at) => Math.floor(((at + 0.5) * count) / PAGES)),
  );
  let seed = 0;
  for (const page of pages) {
    const found = lines.linesOn(page).lines;
    for (const { why } of found) {
      result.lines.all++;
      result.lines[why ?? 'open']++;
    }
    const open = found.filter(({ why }) => why === undefined);
    const words = open
      .flatMap(({ text }) => text.split(' '))
      .filter((one) => /^\p{L}+$/u.test(one));
    const some = Array.from(
      { length: Math.min(LINES, open.length) },
      (_, at) => open[Math.floor((at * open.length) / Math.min(LINES, open.length))],
    ).filter((one): one is TextLine => one !== undefined);
    for (const { line, text } of some) {
      const wish = wishes[seed++ % wishes.length] ?? 'word';
      const to = wished(wish, text, words, seed);
      if (to === undefined || to === text) continue;
      const { outcome, note } = outcomeOf(lines, bytes, { page, line, text: to });
      result.tries.push({ wish, outcome, note: `${String(page)}: ${text} -> ${to} ${note}` });
    }
  }
  return result;
}

const share = (some: number, all: number) =>
  all === 0 ? '' : `${((100 * some) / all).toFixed(1)} %`;

function print(results: readonly Result[]): void {
  const sets = [...new Set(results.map(({ set }) => set)), 'all'];
  const of = (set: string) => results.filter((one) => set === 'all' || one.set === set);
  console.table(
    Object.fromEntries(
      sets.map((set) => {
        const sum = (key: keyof Result['lines']) =>
          of(set).reduce((all, { lines }) => all + lines[key], 0);
        return [
          set,
          {
            files: of(set).length,
            lines: sum('all'),
            'can be changed': share(sum('open'), sum('all')),
            'no letters known': share(sum('font'), sum('all')),
            'other script': share(sum('script'), sum('all')),
            turned: share(sum('turned'), sum('all')),
          },
        ];
      }),
    ),
  );
  const tries = results.flatMap((one) => one.tries);
  const row = (own: typeof tries) => ({
    tried: own.length,
    ...Object.fromEntries(
      outcomes.map((name) => {
        const count = own.filter(({ outcome }) => outcome === name).length;
        return [name, `${String(count)} (${share(count, own.length)})`];
      }),
    ),
  });
  console.table({
    ...Object.fromEntries(
      wishes.map((name) => [name, row(tries.filter(({ wish }) => wish === name))]),
    ),
    all: row(tries),
  });
}

function made(): void {
  const rows: Record<string, Record<string, number>> = {};
  for (const style of ['word', 'writer'] as const)
    for (const { name, make, changes } of officeTexts) {
      const bytes = make(style);
      const lines = linesIn(opened(bytes));
      const own = (rows[`${style} ${name.replace(/-.*/, 's')}`] ??= { changes: 0 });
      for (const [from, text] of changes) {
        const line = lines.linesOn(0).lines.find((one) => one.text === from);
        own.changes = (own.changes ?? 0) + 1;
        if (line === undefined) {
          // Wider letters can run into the column beside them.
          if (!others.some((one) => one.startsWith('--fonts=')))
            throw new Error(`${name} has no line "${from}"`);
          own['no such line'] = (own['no such line'] ?? 0) + 1;
          continue;
        }
        const { outcome, note } = outcomeOf(lines, bytes, { page: 0, line: line.line, text });
        own[outcome] = (own[outcome] ?? 0) + 1;
        if (isList && outcome !== 'fits')
          console.log(style, name, outcome, note, '|', from, '->', text);
      }
    }
  console.table(rows);
}

if (process.send !== undefined) {
  process.on('message', (file: Listed) => {
    process.send?.(lookAt(file));
  });
  process.send('ready');
} else if (others.includes('--made')) {
  const [usual, bold = usual] = (others.find((one) => one.startsWith('--fonts=')) ?? '')
    .replace('--fonts=', '')
    .split(',');
  if (usual === undefined || usual === '' || bold === undefined) made();
  else inFonts([usual, bold], made);
} else {
  const files = listed().filter(({ name }) => name.includes(part));
  const results: Result[] = [];
  await Promise.all(
    Array.from(
      { length: PROCESSES },
      () =>
        new Promise<void>((resolve, reject) => {
          const child = fork(import.meta.filename, []);
          let now = '';
          child.on('message', (message: 'ready' | Result) => {
            if (message !== 'ready') results.push(message);
            const next = files.shift();
            now = next?.name ?? '';
            if (next === undefined) {
              child.disconnect();
              resolve();
            } else child.send(next);
          });
          child.on('exit', (code) => {
            if (code !== 0) reject(new Error(`A process ended at ${now}`));
          });
        }),
    ),
  );
  if (isList)
    for (const { name, tries } of results)
      for (const { wish, outcome, note } of tries)
        if (outcome !== 'fits') console.log(`${outcome} | ${wish} | ${name} | ${note}`);
  print(results);
}
