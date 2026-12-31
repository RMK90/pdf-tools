import { fork } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { fontFiles } from '../../../packages/pdf-core/src/text/font-files.ts';
import { loadFonts } from '../../../packages/pdf-core/src/text/fonts.ts';
import { COMMON_WORDS, isArabicWord, shapeNames } from './alphabets.ts';
import { changeWord, type Changed, type Refusal, type Route } from './change.ts';
import { judge, opened, type Verdict } from './check.ts';
import { bytesOfFile, listed, own, type Listed } from './files.ts';
import { Fonts, type PageFont } from '../../../packages/pdf-core/src/lines/font.ts';
import { learnShapes } from './learn.ts';
import { linesOf, type PageWord } from './page-words.ts';
import { walkText } from '../../../packages/pdf-core/src/lines/walk.ts';

/**
 * Changes words all over the 110 files, each in a copy of its own, and opens every copy again. For
 * docs/studies/edit-text.md.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/spikes/edit-text/try.ts [part of a name] [--each=<words in a file>]
 *     [--list] [--route="our font"]
 *
 * The words are chosen by numbers that are the same in every run: a word of three to twelve letters
 * that stands on a page, and a common word of the language that is at most two letters longer or shorter.
 */
const PROCESSES = 4;
const option = (name: string) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);
const EACH = Number(option('each') ?? 6);
const route = option('route') as Route | undefined;

export const ours = loadFonts(() => ({
  arabic: readFileSync(fontFiles.arabic),
  latin: readFileSync(fontFiles.latin),
  arabicBold: readFileSync(fontFiles.arabicBold),
  latinBold: readFileSync(fontFiles.latinBold),
}));

export interface Facts {
  readonly fonts: Fonts;
  readonly learned: ReadonlyMap<PageFont, ReadonlyMap<string, number>>;
  readonly sharedForms: ReadonlySet<number>;
}

/** What has to be known of the whole file before a word can change. */
export function factsOf(document: mupdf.PDFDocument, isArabic: boolean): Facts {
  const fonts = new Fonts(mupdf, shapeNames);
  const drawn = new Map<number, number>();
  const pages = Array.from({ length: document.countPages() }, (_, at) => at);
  for (const at of pages)
    walkText(document.findPage(at), {
      fonts,
      onShow: () => undefined,
      onForm: (form) => drawn.set(form, (drawn.get(form) ?? 0) + 1),
    });
  return {
    fonts,
    learned: isArabic
      ? learnShapes(document, fonts, pages)
      : new Map<PageFont, Map<string, number>>(),
    sharedForms: new Set([...drawn].filter(([, times]) => times > 1).map(([form]) => form)),
  };
}

export const saved = (document: mupdf.PDFDocument): Uint8Array =>
  document.saveToBuffer('garbage,compress').asUint8Array().slice();

interface Trial {
  readonly file: string;
  readonly set: string;
  readonly language: string;
  readonly page: number;
  readonly from: string;
  readonly to: string;
  readonly font: string;
  readonly result: Changed | Refusal;
  readonly verdict?: Verdict;
}

/** The same numbers in every run. */
export function numbers(seed: string): () => number {
  let state = Array.from(seed).reduce((sum, sign) => (sum * 31 + sign.charCodeAt(0)) >>> 0, 7);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const isPlain = (text: string) =>
  /^\p{Lu}?\p{Ll}{3,11}$/u.test(text) || /^\p{Script=Arabic}{4,12}$/u.test(text);

function tryFile(one: Listed): Trial[] {
  const bytes = bytesOfFile(one);
  const first = opened(bytes);
  const next = numbers(one.name);
  const pick = <T>(items: readonly T[]) => items[Math.floor(next() * items.length)];
  const count = first.countPages();
  const trials: Trial[] = [];
  const document = opened(bytes);
  const facts = factsOf(document, one.language === 'ar');
  for (let nth = 0; trials.length < EACH && nth < EACH * 5; nth++) {
    const at = Math.floor(next() * count);
    const lines = linesOf(document.findPage(at), facts.fonts);
    const words = lines
      .filter(({ layer }) => layer === 0)
      .flatMap(({ words }) => words)
      .filter(({ text }) => isPlain(text));
    const word: PageWord | undefined = pick(words);
    if (word === undefined) continue;
    const isLarge = /^\p{Lu}/u.test(word.text);
    const language = isArabicWord(word.text) ? 'ar' : one.language === 'ar' ? 'en' : one.language;
    const to = pick(
      COMMON_WORDS[language].filter(
        (common) =>
          common !== word.text &&
          Math.abs(common.length - word.text.length) <= 2 &&
          (language === 'ar' || /^\p{Lu}/u.test(common) === isLarge),
      ),
    );
    if (to === undefined) continue;
    const putBack = asItWas(document.findPage(at), document, word);
    const result = changeWord({
      document,
      page: document.findPage(at),
      lines,
      word,
      to,
      ours,
      ...facts,
      ...(route === undefined ? {} : { route }),
    });
    const trial = {
      file: one.name,
      set: one.set,
      language,
      page: at + 1,
      from: word.text,
      to,
      font: word.letters[0]?.glyph.show.font.name ?? '',
      result,
    };
    if (typeof result === 'string') trials.push(trial);
    else {
      const others = [at - 1, at + 1, 0].filter(
        (other, place, all) =>
          other >= 0 && other < count && other !== at && all.indexOf(other) === place,
      );
      const after = opened(saved(document));
      trials.push({ ...trial, verdict: judge(first, after, at, word, to, result, others) });
      after.destroy();
    }
    putBack();
  }
  return trials;
}

/** The next word is changed in the file as it came. Objects that nothing leads to are not saved. */
export function asItWas(
  page: mupdf.PDFObject,
  document: mupdf.PDFDocument,
  word: PageWord,
): () => void {
  const old = ['Contents', 'Resources'].map((key) => [key, page.get(key)] as const);
  const forms = new Map(
    word.letters.map(({ glyph }) => {
      const { form, bytes } = glyph.show.content;
      return [form, bytes] as const;
    }),
  );
  const lists = [...forms.keys()]
    .filter((form) => form > 0)
    .map((form) => [form, document.newIndirect(form).get('Resources')] as const);
  return () => {
    for (const [key, value] of old)
      if (value.isNull()) page.delete(key);
      else page.put(key, value);
    for (const [form, bytes] of forms) if (form > 0) document.newIndirect(form).writeStream(bytes);
    for (const [form, value] of lists)
      if (!value.isNull()) document.newIndirect(form).put('Resources', value);
  };
}

function show(trials: readonly Trial[]): void {
  const groups = Map.groupBy(trials, ({ language, set }) =>
    language === 'ar' ? 'Arabic words' : set === 'public' ? 'public files' : 'five languages',
  );
  const rows = [...groups, ['all', trials] as const].map(([name, all]) => {
    const made = all.flatMap(({ result, verdict }) =>
      typeof result === 'string' || verdict === undefined ? [] : [{ result, verdict }],
    );
    const times = (which: (one: (typeof made)[number]) => boolean) => made.filter(which).length;
    const refused = (why: Refusal) => all.filter(({ result }) => result === why).length;
    return [
      name,
      {
        words: all.length,
        changed: made.length,
        'own font': times(({ result }) => result.route === 'own font'),
        'own program': times(({ result }) => result.route === 'own program'),
        'same name': times(({ result }) => result.route === 'same name'),
        'our font': times(({ result }) => result.route === 'our font'),
        'does not fit': refused('does not fit'),
        'shared form': refused('in a shared form'),
        'no letters': refused('cannot be written'),
        'label out of reach': refused('label not reachable'),
        'text right': times(({ verdict }) => verdict.isTextRight),
        'old word left': times(({ verdict }) => verdict.oldAtPlace > 0),
        'pixels elsewhere': times(({ verdict }) => verdict.outside > 0),
        'nothing changed': times(({ verdict }) => verdict.inside === 0),
        'other pages': times(({ verdict }) => verdict.otherPages > 0),
      },
    ] as const;
  });
  console.table(Object.fromEntries(rows));
  const made = trials.flatMap(({ result }) => (typeof result === 'string' ? [] : [result]));
  console.table(
    Object.fromEntries(
      [...Map.groupBy(made, ({ alignment }) => alignment)].map(([alignment, own]) => [
        alignment,
        {
          lines: own.length,
          moved: own.filter(({ fitted }) => fitted === 'moved').length,
          spread: own.filter(({ fitted }) => fitted === 'spread').length,
          'as wide': own.filter(({ fitted }) => fitted === 'as wide').length,
        },
      ]),
    ),
  );
}

const [part = ''] = process.argv.slice(2).filter((one) => !one.startsWith('--'));
if (process.send !== undefined) {
  process.on('message', (one: Listed) => {
    process.send?.(tryFile(one), () => process.exit());
  });
} else if (process.argv[1] === import.meta.filename) {
  mkdirSync(own, { recursive: true });
  const trials: Trial[] = [];
  const queue = listed().filter(({ name }) => name.includes(part));
  const next = (one: Listed) =>
    new Promise<void>((resolve) => {
      const child = fork(import.meta.filename, process.argv.slice(2), {
        stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
      });
      let said = '';
      child.stderr?.on('data', (piece: Buffer) => (said += piece.toString()));
      let isDone = false;
      child.on('message', (result) => {
        isDone = true;
        trials.push(...(result as Trial[]));
      });
      child.on('exit', () => {
        if (!isDone) console.error(`Failed: ${one.name}\n${said.slice(-900)}`);
        resolve();
      });
      child.send(one);
    });
  await Promise.all(
    Array.from({ length: PROCESSES }, async () => {
      for (let one = queue.shift(); one !== undefined; one = queue.shift()) await next(one);
    }),
  );
  trials.sort((a, b) => a.file.localeCompare(b.file) || a.page - b.page);
  writeFileSync(path.join(own, 'try.json'), JSON.stringify(trials));
  if (process.argv.includes('--list'))
    for (const { file, page, from, to, font, result, verdict } of trials) {
      const how =
        typeof result === 'string'
          ? result
          : `${result.route}, ${result.fitted}, ${result.alignment}, ${result.by.toFixed(1)} pt${result.label ? ', label' : ''}`;
      const bad =
        verdict === undefined
          ? ''
          : [
              verdict.isTextRight
                ? ''
                : `TEXT -${verdict.gone.join(' ')} +${verdict.come.join(' ')}`,
              verdict.oldAtPlace > 0 ? 'OLD LEFT' : '',
              verdict.outside > 0 ? `OUTSIDE ${String(verdict.outside)}` : '',
              verdict.inside === 0 ? 'NOTHING' : '',
              verdict.otherPages > 0 ? 'OTHER PAGES' : '',
            ]
              .filter((one) => one !== '')
              .join('; ');
      console.log(`${file.slice(0, 44)} ${String(page)}: ${from} > ${to} [${font}] ${how} ${bad}`);
    }
  show(trials);
}
