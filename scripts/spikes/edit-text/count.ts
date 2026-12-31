import { fork } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { itemsOf } from '../../../packages/pdf-core/src/redact/walk.ts';
import { fontFiles } from '../../../packages/pdf-core/src/text/font-files.ts';
import { lettersOf } from '../../../packages/pdf-core/src/text/letters.ts';
import { readPage, textOf } from '../../../packages/reading/src/index.ts';
import {
  alphabetOf,
  canWrite,
  COMMON_WORDS,
  holdsAlphabet,
  isArabicWord,
  type Language,
  shapeNames,
} from './alphabets.ts';
import { Learned, shapesInLine } from './arabic.ts';
import { bytesOfFile, listed, own, type Listed } from './files.ts';
import { Fonts, type Kind, type PageFont } from '../../../packages/pdf-core/src/lines/font.ts';
import {
  directionOf,
  eachLetter,
  walkText,
  type Glyph,
} from '../../../packages/pdf-core/src/lines/walk.ts';

/**
 * In which fonts the text of the public files stands, and which words could be written with them. For
 * docs/studies/edit-text.md. About a minute, four files at a time.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/spikes/edit-text/count.ts [part of a name] [--fonts]
 *
 * "--fonts" lists every font. The result of each file is kept in spike-files/s44-c/count.json, and
 * "--again" makes the tables from it without reading the files.
 */
const PROCESSES = 4;
/** Words of the file itself come from so many of its pages, evenly spread. */
const PAGES_FOR_WORDS = 40;

export type Group = 'whole' | 'cut' | 'no table' | 'outside' | 'drawings' | 'unseen';
const GROUPS: readonly Group[] = ['whole', 'cut', 'no table', 'outside', 'drawings', 'unseen'];

interface FontCount {
  readonly name: string;
  readonly kind: Kind;
  readonly language: Language;
  readonly isWhole: boolean;
  /** Letters, digits and signs that the pages show with it, without spaces. */
  readonly letters: number;
  /** Of them: what is no digit and no sign. Only a word can stand in the place of a word. */
  readonly inWords: number;
  /** Of all: those that no table and no list names, and those of them that the font itself names. */
  readonly nameless: number;
  readonly namelessButInFont: number;
  readonly digits: number;
  readonly hasDigits: boolean;
  /** Of its alphabet, and how many signs have a drawing. */
  readonly missing: string;
  readonly drawn: number;
  /** Shares of words that it could write: of the file as often as they stand there, each once, and common ones. */
  readonly ownWords: number;
  readonly ownDistinct: number;
  readonly commonWords: number;
  /** The same with the numbers that lead to a letter already. */
  readonly commonTyped: number;
  readonly isSerif: boolean;
  readonly isBold: boolean;
  readonly isItalic: boolean;
  /** How wide our font writes the same letters, where 1 is as wide. */
  readonly ours: number;
}

interface FileCount {
  readonly name: string;
  readonly set: Listed['set'];
  readonly language: Language;
  readonly fonts: readonly FontCount[];
  /** Letters of each group on each page, in the order of GROUPS. */
  readonly pages: readonly (readonly number[])[];
  readonly inForms: number;
  readonly inSharedForms: number;
  readonly labelled: number;
  readonly tagged: number;
  readonly turned: number;
  readonly words: number;
  /** Words whose letters come from more than one instruction, and from more than one font. */
  readonly wordsInPieces: number;
  readonly wordsInFonts: number;
  readonly isSigned: boolean;
  readonly unread: number;
}

interface Tally {
  letters: number;
  nameless: number;
  namelessButInFont: number;
  digits: number;
  arabic: number;
  latin: number;
  small: number;
  large: number;
  width: number;
  ours: number;
  readonly learned: Learned;
  /** Letters by page. */
  readonly pages: Map<number, { letters: number; nameless: number }>;
}

const ours = {
  latin: new mupdf.Font('latin', readFileSync(fontFiles.latin)),
  arabic: new mupdf.Font('arabic', readFileSync(fontFiles.arabic)),
};
const widths = new Map<string, number>();
/** Of a letter in our own font. Arabic letters have a width for each shape, so they are left out. */
function ourWidth(letter: string): number {
  const known = widths.get(letter);
  if (known !== undefined) return known;
  const sign =
    Array.from(letter).length === 1 && !isArabicWord(letter)
      ? ours.latin.encodeCharacter(letter)
      : 0;
  const width = sign === 0 ? 0 : ours.latin.advanceGlyph(sign) * 1000;
  widths.set(letter, width);
  return width;
}

function countFile(one: Listed): FileCount {
  const document = new mupdf.PDFDocument(bytesOfFile(one));
  const fonts = new Fonts(mupdf, shapeNames);
  const tallies = new Map<PageFont, Tally>();
  const tallyOf = (font: PageFont) => {
    let tally = tallies.get(font);
    if (tally === undefined) {
      tally = {
        letters: 0,
        nameless: 0,
        namelessButInFont: 0,
        digits: 0,
        arabic: 0,
        latin: 0,
        small: 0,
        large: 0,
        width: 0,
        ours: 0,
        learned: new Learned(),
        pages: new Map(),
      };
      tallies.set(font, tally);
    }
    return tally;
  };
  const count = document.countPages();
  const unseen = Array.from({ length: count }, () => 0);
  const formPages = new Map<number, Set<number>>();
  const formLetters = new Map<number, number>();
  const sums = { labelled: 0, tagged: 0, turned: 0, words: 0, pieces: 0, mixed: 0, unread: 0 };
  for (let at = 0; at < count; at++) {
    const arabic: (Glyph & { letter: string; width: number; size: number })[] = [];
    let word: { shows: Set<number>; fonts: Set<PageFont>; letters: number } | undefined;
    let last: { x: number; y: number } | undefined;
    let nth = 0;
    const endWord = () => {
      if (word !== undefined && word.letters > 1) {
        sums.words++;
        if (word.shows.size > 1) sums.pieces++;
        if (word.fonts.size > 1) sums.mixed++;
      }
      word = undefined;
    };
    walkText(document.findPage(at), {
      fonts,
      onForm(form) {
        formPages.set(form, (formPages.get(form) ?? new Set()).add(at));
      },
      onShow(show) {
        nth++;
        const { font, mode, content, marks, matrix } = show;
        const isUnseen = mode === 3 || mode === 7;
        if (font.step === undefined) {
          eachLetter(show, () => sums.unread++);
          return;
        }
        const tally = tallyOf(font);
        const onPage = tally.pages.get(at) ?? { letters: 0, nameless: 0 };
        tally.pages.set(at, onPage);
        const { scale, turn } = directionOf(show);
        const size = show.size * Math.hypot(matrix[2], matrix[3]);
        const [a, b, , , e, f] = matrix;
        let shown = 0;
        eachLetter(show, (code, _token, _nth, along, advance) => {
          const letter = font.letterOf(code);
          const [x, y] = [a * along + e, b * along + f];
          const isBlank = letter?.trim() === '' || (letter === undefined && !font.isDrawn(code));
          const isLetter = letter !== undefined && /[\p{L}\p{M}\p{N}]/u.test(letter);
          const far = last === undefined ? 9 : Math.hypot(x - last.x, y - last.y) / (size || 1);
          if (isBlank || !isLetter || far > 0.15) endWord();
          last = { x: x + a * advance, y: y + b * advance };
          if (isBlank) return;
          if (isLetter && !isArabicWord(letter)) {
            word ??= { shows: new Set(), fonts: new Set(), letters: 0 };
            word.shows.add(nth);
            word.fonts.add(font);
            word.letters++;
          }
          if (isUnseen) {
            unseen[at] = (unseen[at] ?? 0) + 1;
            return;
          }
          shown++;
          tally.letters++;
          onPage.letters++;
          if (letter === undefined || !font.isReadable(code)) {
            tally.nameless++;
            onPage.nameless++;
            if (letter !== undefined || (font.signOf(code)?.letters.size ?? 0) > 0)
              tally.namelessButInFont++;
            if (letter === undefined) return;
          }
          if (/\p{N}/u.test(letter)) tally.digits++;
          if (/\p{Lu}/u.test(letter)) tally.large++;
          if (/\p{Ll}/u.test(letter)) tally.small++;
          if (isArabicWord(letter)) {
            tally.arabic++;
            if (turn === 0 || turn === 180)
              arabic.push({
                show,
                code,
                token: 0,
                nth: 0,
                along,
                advance,
                x: Math.min(x, x + a * advance),
                y,
                letter: letter.normalize('NFKC'),
                width: Math.abs(advance * scale),
                size,
              });
          } else {
            if (/\p{L}/u.test(letter)) tally.latin++;
            const own = ourWidth(letter);
            if (own > 0) {
              tally.width += font.widthOf(code);
              tally.ours += own;
            }
          }
        });
        if (content.form > 0)
          formLetters.set(content.form, (formLetters.get(content.form) ?? 0) + shown);
        if (marks.isLabelled) sums.labelled += shown;
        if (marks.isTagged) sums.tagged += shown;
        if (turn !== 0) sums.turned += shown;
      },
    });
    endWord();
    const lines = Map.groupBy(arabic, ({ y }) => Math.round(y * 2));
    for (const line of lines.values())
      for (const { from, shape } of shapesInLine(line))
        tallyOf(from.show.font).learned.add(from.code, shape);
  }
  const vocabulary = wordsOfFile(document);
  const counted = [...tallies]
    .filter(([, { letters }]) => letters > 0)
    .map(([font, tally]) => ({
      font,
      tally,
      count: countFont(font, tally, one.language, vocabulary),
    }));
  const pages = Array.from({ length: count }, (_, at) => {
    const groups = new Map<Group, number>([['unseen', unseen[at] ?? 0]]);
    for (const { tally, count } of counted) {
      const own = tally.pages.get(at);
      if (own === undefined) continue;
      for (const [group, letters] of groupsOf(count, own.letters, own.nameless))
        groups.set(group, (groups.get(group) ?? 0) + letters);
    }
    return GROUPS.map((group) => groups.get(group) ?? 0);
  });
  const fields = document.getTrailer().get('Root', 'AcroForm', 'Fields');
  return {
    name: one.name,
    set: one.set,
    language: one.language,
    fonts: counted.map(({ count }) => count),
    pages,
    inForms: [...formLetters.values()].reduce((sum, letters) => sum + letters, 0),
    inSharedForms: [...formLetters]
      .filter(([form]) => (formPages.get(form)?.size ?? 0) > 1)
      .reduce((sum, [, letters]) => sum + letters, 0),
    labelled: sums.labelled,
    tagged: sums.tagged,
    turned: sums.turned,
    words: sums.words,
    wordsInPieces: sums.pieces,
    wordsInFonts: sums.mixed,
    isSigned: hasSignature(itemsOf(fields)),
    unread: sums.unread,
  };
}

function hasSignature(fields: readonly mupdf.PDFObject[], depth = 0): boolean {
  return fields.some(
    (field) =>
      (field.get('FT').toString() === '/Sig' && !field.get('V').isNull()) ||
      (depth < 8 && hasSignature(itemsOf(field.get('Kids')), depth + 1)),
  );
}

/** Letters of a font on a page, by where they count. */
export function groupsOf(
  { kind, isWhole }: Pick<FontCount, 'kind' | 'isWhole'>,
  letters: number,
  nameless: number,
): (readonly [Group, number])[] {
  const named: Group =
    kind === 'outside' ? 'outside' : kind === 'drawings' ? 'drawings' : isWhole ? 'whole' : 'cut';
  return [
    ['no table', nameless],
    [named, letters - nameless],
  ];
}

function countFont(
  font: PageFont,
  tally: Tally,
  ofFile: Language,
  vocabulary: ReadonlyMap<string, number>,
): FontCount {
  const isArabicFont = tally.arabic > tally.latin;
  const language = isArabicFont ? 'ar' : ofFile === 'ar' ? 'en' : ofFile;
  const held = new Set(font.held);
  const typed = new Set(font.typed.keys());
  for (const [shape, code] of tally.learned.codes()) {
    if (!font.agrees(code, shape.slice(0, -1))) continue;
    held.add(shape);
    typed.add(shape);
  }
  // A font with rules for the shapes of letters keeps their signs where none was taken out.
  const drawn = font.program?.signs.filter(({ isDrawn }) => isDrawn).length ?? 0;
  if (isArabicFont && ['init', 'medi', 'fina'].every((rule) => font.program?.rules.has(rule))) {
    const all = font.program?.signs.length ?? 0;
    if (drawn > all * 0.9)
      for (const shape of alphabetOf('ar')) if (held.has(shape.slice(0, -1))) held.add(shape);
  }
  const isAllLarge = tally.large > 20 && tally.small < tally.large * 0.02;
  const inCase = (word: string) => (isAllLarge ? word.toUpperCase() : word);
  let [all, can, distinct, canDistinct] = [0, 0, 0, 0];
  for (const [word, times] of vocabulary) {
    if (isArabicWord(word) !== isArabicFont) continue;
    all += times;
    distinct++;
    if (!canWrite(inCase(word), held)) continue;
    can += times;
    canDistinct++;
  }
  const common = COMMON_WORDS[language];
  const share = (letters: ReadonlySet<string>) =>
    common.filter((word) => canWrite(inCase(word), letters)).length / common.length;
  const digits = isArabicFont && !held.has('1') ? '٠١٢٣٤٥٦٧٨٩' : '0123456789';
  return {
    name: font.name,
    kind: font.kind,
    language,
    isWhole: holdsAlphabet(held, language),
    letters: tally.letters,
    inWords: tally.arabic + tally.latin,
    nameless: tally.nameless,
    namelessButInFont: tally.namelessButInFont,
    digits: tally.digits,
    hasDigits: Array.from(digits).every((digit) => held.has(digit)),
    missing: alphabetOf(language)
      .filter((letter) => !held.has(letter))
      .slice(0, 60)
      .join(' '),
    drawn,
    ownWords: all === 0 ? 0 : can / all,
    ownDistinct: distinct === 0 ? 0 : canDistinct / distinct,
    commonWords: share(held),
    commonTyped: share(typed),
    isSerif: font.isSerif,
    isBold: font.isBold,
    isItalic: font.isItalic,
    ours: tally.width === 0 ? 0 : tally.ours / tally.width,
  };
}

/** With those of which nobody can say what they are: nothing can be written with their font. */
const inWordsOf = ({ inWords, nameless, namelessButInFont }: FontCount) =>
  inWords + nameless - namelessButInFont;

/** Words of three letters and more, with how often they stand there. */
function wordsOfFile(document: mupdf.PDFDocument): Map<string, number> {
  const words = new Map<string, number>();
  const count = document.countPages();
  const step = Math.max(1, count / PAGES_FOR_WORDS);
  for (let at = 0; at < count; at += step) {
    const page = document.loadPage(Math.floor(at));
    const text = textOf(readPage(lettersOf(page))).normalize('NFKC');
    page.destroy();
    for (const [word] of text.replaceAll('ـ', '').matchAll(/[\p{L}\p{M}]{3,}/gu))
      words.set(word, (words.get(word) ?? 0) + 1);
  }
  return words;
}

// Tables

const percent = (part: number, all: number) =>
  all === 0 ? '-' : `${((100 * part) / all).toFixed(part / all < 0.1 ? 1 : 0)}%`;
const sum = <T>(items: readonly T[], of: (item: T) => number) =>
  items.reduce((all, item) => all + of(item), 0);

interface Row {
  readonly title: string;
  readonly files: readonly FileCount[];
  /** Only text in fonts of this script. */
  readonly script?: 'ar' | 'latin';
}

function show(results: readonly FileCount[]): void {
  const publicOnes = results.filter(({ set }) => set === 'public');
  const languages = results.filter(({ set }) => set === 'five languages');
  const arabic = results.filter(({ language }) => language === 'ar');
  const rows: Row[] = [
    { title: 'public', files: publicOnes },
    { title: 'five languages', files: languages },
    ...(['de', 'es', 'fr', 'it', 'pt'] as const).map((language) => ({
      title: `  ${language}`,
      files: languages.filter((one) => one.language === language),
    })),
    { title: 'Arabic files, Arabic letters', files: arabic, script: 'ar' },
    { title: 'Arabic files, the rest', files: arabic, script: 'latin' },
  ];
  const fontsOf = ({ files, script }: Row) =>
    files.flatMap(({ fonts }) =>
      fonts.filter(
        ({ language }) => script === undefined || (language === 'ar') === (script === 'ar'),
      ),
    );
  console.log('\nLetters by the font they stand in');
  console.table(
    Object.fromEntries(
      rows.map((row) => {
        const groups = new Map<Group, number>();
        for (const font of fontsOf(row))
          for (const [group, letters] of groupsOf(font, font.letters, font.nameless))
            groups.set(group, (groups.get(group) ?? 0) + letters);
        if (row.script === undefined)
          groups.set(
            'unseen',
            sum(row.files, ({ pages }) => sum(pages, (page) => page[5] ?? 0)),
          );
        const all = sum([...groups.values()], (letters) => letters);
        return [
          row.title,
          {
            files: row.files.length,
            letters: all,
            ...Object.fromEntries(
              GROUPS.map((group) => [group, percent(groups.get(group) ?? 0, all)]),
            ),
          },
        ];
      }),
    ),
  );
  for (const [title, of] of [
    [
      'Files in which at least 90% of the letters stand in one kind of font',
      ({ pages }: FileCount) => [GROUPS.map((_, at) => sum(pages, (page) => page[at] ?? 0))],
    ],
    ['Pages in which at least 90% do, of those with letters', ({ pages }: FileCount) => pages],
  ] as const) {
    console.log(`\n${title}`);
    console.table(
      Object.fromEntries(
        rows
          .filter(({ script }) => script !== 'latin')
          .map(({ title: name, files }) => {
            const units = files.flatMap(of).filter((unit) => sum(unit, (one) => one) > 0);
            const main = units.map((unit) =>
              unit.findIndex((one) => one >= 0.9 * sum(unit, (each) => each)),
            );
            return [
              name,
              {
                all: units.length,
                ...Object.fromEntries(
                  [...GROUPS, 'mixed'].map((group, at) => [
                    group,
                    main.filter((one) => (one < 0 ? GROUPS.length : one) === at).length,
                  ]),
                ),
              },
            ];
          }),
      ),
    );
  }
  /** Files count alike here, so that a few large ones do not decide. */
  const perFile = (row: Row, group: string) =>
    group !== 'embedded, all'
      ? []
      : row.files.flatMap((file) => {
          const fonts = fontsOf({ ...row, files: [file] }).filter(({ kind }) => kind !== 'outside');
          const letters = sum(fonts, inWordsOf);
          const can = sum(fonts, (font) => font.inWords * font.commonWords);
          return letters < 200 ? [] : [{ share: can / letters }];
        });
  console.log(
    '\nWords that could be written with the font of a letter, on average over the letters',
  );
  console.table(
    Object.fromEntries(
      rows.flatMap((row) =>
        (['whole', 'cut', 'drawings', 'embedded, all'] as const).map((group) => {
          const fonts = fontsOf(row).filter(
            (font) =>
              font.kind !== 'outside' &&
              (group === 'embedded, all' ||
                (group === 'drawings'
                  ? font.kind === 'drawings'
                  : font.kind !== 'drawings' && font.isWhole === (group === 'whole'))),
          );
          const all = sum(fonts, inWordsOf);
          const mean = (of: (font: FontCount) => number) =>
            percent(
              sum(fonts, (font) => font.inWords * of(font)),
              all,
            );
          return [
            `${row.title}, ${group}`,
            {
              letters: all,
              'words of the file': mean(({ ownWords }) => ownWords),
              'mean of files': percent(
                sum(perFile(row, group), ({ share }) => share),
                perFile(row, group).length,
              ),
              'each once': mean(({ ownDistinct }) => ownDistinct),
              'common words': mean(({ commonWords }) => commonWords),
              'with signs in use': mean(({ commonTyped }) => commonTyped),
              'digits, all ten there': percent(
                sum(fonts, ({ digits, hasDigits }) => (hasDigits ? digits : 0)),
                sum(fonts, ({ digits }) => digits),
              ),
            },
          ];
        }),
      ),
    ),
  );
  console.log(
    '\nCommon words that could be written, by the length of the file and by the use of the font',
  );
  const lengths = [
    ['1 to 3 pages', 1, 3],
    ['4 to 20', 4, 20],
    ['21 to 100', 21, 100],
    ['more', 101, Infinity],
  ] as const;
  console.table(
    Object.fromEntries(
      lengths.map(([title, least, most]) => {
        const files = results.filter(({ pages }) => pages.length >= least && pages.length <= most);
        const shares = files.flatMap(({ fonts }) => {
          const own = fonts
            .filter(({ kind }) => kind !== 'outside')
            .sort((a, b) => inWordsOf(b) - inWordsOf(a));
          const letters = sum(own, inWordsOf);
          const [first] = own;
          if (first === undefined || letters < 200) return [];
          const others = own.slice(1);
          return [
            {
              all: sum(own, (font) => font.inWords * font.commonWords) / letters,
              first: first.commonWords,
              others:
                others.length === 0
                  ? undefined
                  : sum(others, (font) => font.inWords * font.commonWords) /
                    Math.max(1, sum(others, inWordsOf)),
            },
          ];
        });
        const others = shares.flatMap((share) =>
          share.others === undefined ? [] : [share.others],
        );
        return [
          title,
          {
            files: shares.length,
            'mean of files': percent(
              sum(shares, ({ all }) => all),
              shares.length,
            ),
            'worst file': percent(Math.min(...shares.map(({ all }) => all)), 1),
            'the most used font': percent(
              sum(shares, ({ first }) => first),
              shares.length,
            ),
            'the other fonts': percent(
              sum(others, (share) => share),
              others.length,
            ),
          },
        ];
      }),
    ),
  );
  console.log('\nWhat stands in the way');
  console.table(
    Object.fromEntries(
      rows
        .filter(({ script }) => script === undefined)
        .concat([{ title: 'Arabic files', files: arabic }])
        .map(({ title, files }) => {
          const letters = sum(files, ({ fonts }) => sum(fonts, (font) => font.letters));
          const of = (key: 'inForms' | 'inSharedForms' | 'labelled' | 'tagged' | 'turned') =>
            percent(
              sum(files, (file) => file[key]),
              letters,
            );
          const words = sum(files, (file) => file.words);
          return [
            title,
            {
              'in forms': of('inForms'),
              'on several pages': of('inSharedForms'),
              ActualText: of('labelled'),
              tagged: of('tagged'),
              turned: of('turned'),
              'words in pieces': percent(
                sum(files, ({ wordsInPieces }) => wordsInPieces),
                words,
              ),
              'in two fonts': percent(
                sum(files, ({ wordsInFonts }) => wordsInFonts),
                words,
              ),
              signed: files.filter(({ isSigned }) => isSigned).length,
              'not read': sum(files, ({ unread }) => unread),
              'nameless, named in font': percent(
                sum(files, ({ fonts }) => sum(fonts, (font) => font.namelessButInFont)),
                sum(files, ({ fonts }) => sum(fonts, (font) => font.nameless)),
              ),
            },
          ];
        }),
    ),
  );
  console.log('\nHow the text looks, and how wide our font writes the same letters');
  console.table(
    Object.fromEntries(
      rows
        .filter(({ script }) => script !== 'ar')
        .map((row) => {
          const fonts = fontsOf(row);
          const all = sum(fonts, ({ letters }) => letters);
          const part = (which: (font: FontCount) => boolean) =>
            percent(
              sum(fonts.filter(which), ({ letters }) => letters),
              all,
            );
          const wide = fonts.filter(({ ours: one }) => one > 0);
          return [
            row.title,
            {
              serif: part(({ isSerif }) => isSerif),
              bold: part(({ isBold }) => isBold),
              italic: part(({ isItalic }) => isItalic),
              'like Times': part(({ name }) => /times|tinos|liberation ?serif/i.test(name)),
              'like Arial': part(({ name }) => /arial|helvetica|liberation ?sans/i.test(name)),
              'like Calibri, Cambria': part(({ name }) =>
                /calibri|cambria|carlito|caladea/i.test(name),
              ),
              'ours is wider by': `${(
                (sum(wide, ({ ours: one, letters }) => one * letters) /
                  sum(wide, ({ letters }) => letters) -
                  1) *
                100
              ).toFixed(1)}%`,
            },
          ];
        }),
    ),
  );
}

const [part = ''] = process.argv.slice(2).filter((one) => !one.startsWith('--'));
if (process.send !== undefined) {
  process.on('message', (one: Listed) => {
    process.send?.(countFile(one), () => process.exit());
  });
} else if (process.argv[1] === import.meta.filename) {
  mkdirSync(own, { recursive: true });
  const kept = path.join(own, 'count.json');
  let results: FileCount[] = [];
  if (process.argv.includes('--again'))
    results = (JSON.parse(readFileSync(kept, 'utf8')) as FileCount[]).filter(({ name }) =>
      name.includes(part),
    );
  else {
    const queue = listed().filter(({ name }) => name.includes(part));
    const next = (one: Listed) =>
      new Promise<void>((resolve) => {
        const child = fork(import.meta.filename, { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
        const before = results.length;
        child.on('message', (result) => results.push(result as FileCount));
        child.on('exit', (code) => {
          if (code !== 0 || results.length === before) console.error(`Failed: ${one.name}`);
          resolve();
        });
        child.send(one);
      });
    await Promise.all(
      Array.from({ length: PROCESSES }, async () => {
        for (let one = queue.shift(); one !== undefined; one = queue.shift()) await next(one);
      }),
    );
    results.sort((a, b) => a.name.localeCompare(b.name));
    if (part === '') writeFileSync(kept, JSON.stringify(results));
  }
  if (process.argv.includes('--fonts'))
    for (const { name, fonts } of results) {
      console.log(`\n${name}`);
      for (const font of [...fonts].sort((a, b) => b.letters - a.letters))
        console.log(
          `  ${font.name.slice(0, 34).padEnd(34)} ${font.kind.padEnd(8)} ${font.language} ` +
            `${font.isWhole ? 'whole' : 'cut  '} ${String(font.letters).padStart(7)} letters, ` +
            `${String(font.nameless)} nameless (${String(font.namelessButInFont)} in font), ${String(font.drawn)} signs, ` +
            `words ${[font.ownWords, font.ownDistinct, font.commonWords, font.commonTyped].map((one) => percent(one, 1)).join(' ')}` +
            (font.isWhole ? '' : `, not ${font.missing.slice(0, 90)}`),
        );
    }
  show(results);
}
