import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
  blocksProblems,
  partsOfRecognised,
  readBlocks,
  textOfBlock,
  withDots,
  type Block,
  type Box,
  type PageBlocks,
  type PageParts,
  type RecognisedLine,
  type RecognisedPage,
  type RecognisedText,
} from '../src/index.ts';

/** Text that was read from pictures as headings, paragraphs and lists, see docs/tools/scan-to-word.md. */
const recorded = (name: string): RecognisedText =>
  JSON.parse(
    readFileSync(new URL(`../../../fixtures/recognised/${name}.json`, import.meta.url), 'utf8'),
  ) as RecognisedText;

function blocksOf(pages: readonly RecognisedPage[]): readonly PageBlocks[] {
  const parts = partsOfRecognised(pages);
  const document = readBlocks(
    pages.map(({ page }) => parts.get(page) as PageParts),
    new Map(),
  );
  expect(blocksProblems(document)).toEqual([]);
  return document.pages;
}
const all = (pages: readonly PageBlocks[]): Block[] =>
  pages.flatMap(({ sections }) => sections.flatMap(({ blocks }) => blocks));
const lettersIn = (text: string) => (text.match(/[\p{L}\p{N}]/gu) ?? []).sort().join('');

interface Written {
  readonly text: string;
  readonly at: readonly [left: number, baseline: number];
  readonly size?: number;
  readonly isRtl?: boolean;
  readonly confidence?: number;
}

/** How high and how low the ink of a word reaches, about as in most fonts. */
const heightOf = (word: string) =>
  /[أإآ]/.test(word)
    ? 0.86
    : /[A-Zbdfhijkl\d\u0600-\u06ff]/.test(word)
      ? 0.72
      : /t/.test(word)
        ? 0.62
        : 0.52;
const depthOf = (word: string) => (/[gjpqy]|[رزومن]$/.test(word) ? 0.21 : 0);
/** A line as it is read from a picture: words with boxes around their ink, half a size wide for each letter. */
function line(written: Written): RecognisedLine {
  const {
    text,
    at: [start, baseline],
    size = 10,
    isRtl = false,
    confidence = 0.9,
  } = written;
  let along = 0;
  const words = text.split(' ').map((word) => {
    const [from, to] = [along, along + word.length * size * 0.5];
    along = to + size * 0.3;
    const box: Box = [
      isRtl ? start - to : start + from,
      baseline - size * heightOf(word),
      isRtl ? start - from : start + to,
      baseline + size * depthOf(word),
    ];
    const isNumber = !/\p{L}/u.test(word);
    return {
      text: word,
      box,
      direction: isRtl && !isNumber ? ('rtl' as const) : ('ltr' as const),
      confidence,
    };
  });
  const boxes = words.map(({ box }) => box);
  return {
    direction: isRtl ? 'rtl' : 'ltr',
    baseline,
    words,
    box: [
      Math.min(...boxes.map(([left]) => left)),
      Math.min(...boxes.map(([, top]) => top)),
      Math.max(...boxes.map(([, , right]) => right)),
      Math.max(...boxes.map(([, , , bottom]) => bottom)),
    ],
  };
}
const page = (lines: readonly Written[], number = 0): RecognisedPage => ({
  page: number,
  width: 595,
  height: 842,
  slant: 0,
  direction: lines[0]?.isRtl === true ? 'rtl' : 'ltr',
  lines: lines.map(line),
  unread: 0,
});

describe('what was recorded', () => {
  // Lines that reach the edge, without a full stop, go on in the next: so of two paragraphs one is made.
  test.each([
    ['english', 4],
    ['arabic', 4],
    ['arabic-slanted', 4],
    ['mixed', 4],
    ['arabic-digits', 3],
  ])('%s: %i paragraphs, each letter once', (name, count) => {
    const { pages } = recorded(name);
    const read = blocksOf(pages);
    const blocks = all(read);
    expect(blocks.map(({ kind }) => kind)).toEqual(
      Array.from({ length: count }, () => 'paragraph'),
    );
    const given = pages.flatMap(({ lines }) =>
      lines.flatMap(({ words }) => words.map(({ text }) => text)),
    );
    expect(lettersIn(blocks.map(textOfBlock).join(''))).toBe(lettersIn(given.join('')));
  });

  test('words stay in the order in which they were read, numbers and Latin names among Arabic too', () => {
    const { pages } = recorded('mixed');
    const words = pages[0]?.lines.flatMap((own) => own.words.map(({ text }) => text)) ?? [];
    expect(all(blocksOf(pages)).map(textOfBlock).join(' ')).toBe(words.join(' '));
  });

  test('a paragraph runs as its letters do', () => {
    const directions = all(blocksOf(recorded('mixed').pages)).map((block) =>
      block.kind === 'paragraph' ? block.direction : undefined,
    );
    expect(directions).toEqual(['rtl', 'rtl', 'ltr', 'rtl']);
  });
});

test('larger lines are headings, the larger the higher', () => {
  const body = 'the words of this paragraph go on to the end of the line and then';
  const blocks = all(
    blocksOf([
      page([
        { text: 'Report on the library', at: [60, 60], size: 20 },
        { text: body, at: [60, 100] },
        { text: 'begin again.', at: [60, 114] },
        { text: 'What changed', at: [60, 150], size: 14 },
        { text: body, at: [60, 175] },
        { text: 'stop.', at: [60, 189] },
      ]),
    ]),
  );
  expect(blocks.map((block) => [block.kind, 'level' in block ? block.level : 0])).toEqual([
    ['heading', 1],
    ['paragraph', 0],
    ['heading', 2],
    ['paragraph', 0],
  ]);
});

test('lines whose ink is a little higher or lower have one size', () => {
  const sizes = [10, 10.6, 9.5, 10.2];
  const blocks = all(
    blocksOf([
      page(
        sizes.map((size, at) => ({
          text: 'one two three four five six seven eight nine ten',
          at: [60, 100 + at * 14] as const,
          size,
        })),
      ),
    ]),
  );
  const runs = blocks.flatMap((block) => (block.kind === 'paragraph' ? block.runs : []));
  expect(new Set(runs.map(({ size }) => size)).size).toBe(1);
});

describe('a line is a heading only when that is sure', () => {
  const words = 'the words of this text go on to the end of the line and then';
  const others = 'on this page are more of them and they are larger than those';
  const text = (from: number, count: number, size = 10, own = words): Written[] =>
    Array.from({ length: count }, (_, at) => ({
      text: own,
      at: [60, from + at * size * 1.4],
      size,
    }));
  const large = { text: 'What has changed', at: [60, 150], size: 14 } as const;
  const kindsOf = (...pages: RecognisedPage[]) => {
    const blocks = all(blocksOf(pages));
    const given = pages.flatMap(({ lines }) =>
      lines.flatMap((own) => own.words.map((word) => word.text)),
    );
    expect(lettersIn(blocks.map(textOfBlock).join(''))).toBe(lettersIn(given.join('')));
    return blocks.map(({ kind }) => kind);
  };

  test('with room above it, in larger print, on a page that was read well', () => {
    const lines = [...text(60, 4), large, ...text(175, 4)];
    expect(kindsOf(page(lines))).toEqual(['paragraph', 'heading', 'paragraph']);
  });

  test.each<[string, RecognisedPage[]]>([
    [
      'close under the line above',
      [
        page([
          ...text(60, 4),
          { text: 'and begin again.', at: [60, 116] },
          { ...large, at: [60, 133] },
          ...text(155, 4),
        ]),
      ],
    ],
    [
      'four short lines in larger print',
      [
        page([
          ...text(60, 4),
          ...['Open the door', 'Close the window', 'Bring a book', 'Leave the key'].map(
            (own, at) => ({ text: own, at: [60, 150 + at * 20] as const, size: 14 }),
          ),
        ]),
      ],
    ],
    [
      'a page in larger print than the others',
      [
        page(text(60, 30)),
        page(
          [0, 1, 2, 3, 4].flatMap((at) => text(60 + at * 80, 2, 13, others)),
          1,
        ),
      ],
    ],
    [
      'a page with much print outside of its words',
      [{ ...page([...text(60, 4), large, ...text(175, 4)]), unread: 0.3 }],
    ],
    [
      'a page where the sizes jump from line to line',
      [
        page([
          ...[10, 8.6, 11.5, 10, 8.7, 11.6].flatMap((size, at) => text(60 + at * 14, 1, size)),
          { ...large, at: [60, 170] },
        ]),
      ],
    ],
    [
      'a word that the engine is not sure of',
      [page([...text(60, 4), { ...large, confidence: 0.3 }, ...text(175, 4)])],
    ],
    [
      'a line that goes on with a sentence',
      [page([...text(60, 4), { ...large, text: 'and what has changed' }, ...text(175, 4)])],
    ],
    ['a letter over a figure', [page([...text(60, 4), { ...large, text: 'A' }, ...text(175, 4)])]],
  ])('%s is none', (_, pages) => {
    expect(kindsOf(...pages)).not.toContain('heading');
  });
});

test('Arabic lines beside Latin ones are no headings, though their ink is as high as other letters', () => {
  const blocks = all(
    blocksOf([
      page([
        ...['one two three four five six seven', 'one two three four five six seven'].map(
          (text, at) => ({ text, at: [60, 100 + at * 14] as const }),
        ),
        ...['المكتبة العامة للكتاب', 'الكتاب الأول كله'].map((text, at) => ({
          text,
          at: [535, 160 + at * 30] as const,
          size: 13,
          isRtl: true,
        })),
      ]),
    ]),
  );
  expect(blocks.map(({ kind }) => kind)).not.toContain('heading');
});

test('labels make a list, from both sides', () => {
  const [english] = all(
    blocksOf([
      page([
        { text: '1. Open the door', at: [60, 100] },
        { text: '2. Close the door', at: [60, 118] },
      ]),
    ]),
  );
  expect(english?.kind === 'list' && english.items.map(({ label }) => label)).toEqual(['1.', '2.']);
  const [arabic] = all(
    blocksOf([
      page([
        { text: '1. افتح الباب', at: [535, 100], isRtl: true },
        { text: '2. أغلق الباب', at: [535, 118], isRtl: true },
      ]),
    ]),
  );
  expect(arabic?.kind === 'list' && arabic.direction).toBe('rtl');
  expect(arabic?.kind === 'list' && arabic.items.map(({ label }) => label)).toEqual(['1.', '2.']);
});

test('dots that were read as other signs are dots again, where several lines have one', () => {
  const page1 = page([
    { text: '* Bring a card', at: [60, 100] },
    { text: '« Choose a book', at: [60, 118] },
    { text: '+ Read it here', at: [60, 136] },
  ]);
  const [list] = all(blocksOf(withDots([page1])));
  expect(list?.kind === 'list' && list.items.map(({ label }) => label)).toEqual(['•', '•', '•']);

  const arabic = page([
    { text: '٠ أحضر بطاقتك معك', at: [535, 100], isRtl: true },
    { text: '٠ اختر كتابا واحدا', at: [535, 118], isRtl: true },
  ]);
  const [other] = all(blocksOf(withDots([arabic])));
  expect(other?.kind === 'list' && other.items.map(({ label }) => label)).toEqual(['•', '•']);

  // One alone can be meant, and so can one before a number, or a quotation that ends.
  for (const lines of [
    ['© The library', 'Open to all'],
    ['+ 12 more', '+ 14 more'],
    ['« Bonjour »', '« Bonsoir »'],
  ]) {
    const kept = [page(lines.map((text, at) => ({ text, at: [60, 100 + at * 18] as const })))];
    expect(withDots(kept)).toEqual(kept);
  }
});

test('two columns are read one after the other, in Arabic the right one first', () => {
  const words = 'one two three four five six seven eight';
  const column = (left: number, name: string): Written[] =>
    Array.from({ length: 8 }, (_, at) => ({
      text: at === 0 ? `${name} two three four five six seven eight` : words,
      at: [left, 100 + at * 14] as const,
    }));
  const [english] = blocksOf([page([...column(50, 'Left'), ...column(320, 'Right')])]);
  expect(english?.sections.map(({ columns }) => columns)).toEqual([2]);
  expect(textOfBlock(english?.sections[0]?.blocks[0] as Block)).toMatch(/^Left/);

  const arabic = (right: number, name: string): Written[] =>
    Array.from({ length: 8 }, (_, at) => ({
      text: `${at === 0 ? name : 'أيضا'} قرأ الزائر كتابا في قاعة المكتبة الكبيرة`,
      at: [right, 100 + at * 14] as const,
      isRtl: true,
    }));
  const [turned] = blocksOf([page([...arabic(545, 'يمين'), ...arabic(275, 'يسار')])]);
  expect(turned?.sections.map(({ columns, direction }) => [columns, direction])).toEqual([
    [2, 'rtl'],
  ]);
  expect(textOfBlock(turned?.sections[0]?.blocks[0] as Block)).toMatch(/^يمين/);
});

test('words that lie over each other stay whole', () => {
  const one = line({ text: 'المكتبة العامة', at: [500, 100], isRtl: true });
  const [first, second] = one.words;
  if (first === undefined || second === undefined) throw new Error('Two words were written');
  // Arabic letters reach over their neighbours, and some boxes are far too narrow.
  const narrow: Box = [first.box[0] - 1, second.box[1], first.box[0] + 3, second.box[3]];
  const [block] = all(
    blocksOf([{ ...page([]), lines: [{ ...one, words: [first, { ...second, box: narrow }] }] }]),
  );
  expect(textOfBlock(block as Block)).toBe('المكتبة العامة');
});

test.each([
  ['at the same place', 0, 0],
  ['the second within the first', 4, -4],
])('digits of two numbers that lie over each other are all there: %s', (_, from, to) => {
  const read = line({ text: '100 100', at: [60, 100] });
  const [first, second] = read.words;
  if (first === undefined || second === undefined) throw new Error('Two words were written');
  const [left, top, right, bottom] = first.box;
  const words = [first, { ...second, box: [left + from, top, right + to, bottom] as const }];
  const [block] = all(blocksOf([{ ...page([]), lines: [{ ...read, words }] }]));
  expect(textOfBlock(block as Block)).toBe('100 100');
});

test('a page without lines has no letters', () => {
  expect(partsOfRecognised([page([], 3)]).get(3)?.letters).toEqual([]);
});
