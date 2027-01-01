import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import {
  isHardToRead,
  onPage,
  recognisedProblems,
  UNREAD_LIMIT,
  type RecognisedPage,
} from '@pdf-tools/reading';
import { beforeAll, describe, expect, test } from 'vitest';
import { pale, scanPdf, scans, speckled, tablePdf, tables } from '../../../../fixtures/scans.ts';
import { drawnLines } from './drawn-lines.ts';
import { nodeTesseract } from './node.ts';
import { darkened, DPI, evenLight, greyOf, type Drawn, type Grey } from './picture.ts';
import { piecesOf } from './pieces.ts';
import { readAgain, readPage } from './read-page.ts';
import type { Tesseract } from './tesseract.ts';

/** With the real engine, on scans that we made. What it misreads is its affair, where it stands is ours. */
let arabic: Tesseract;
beforeAll(async () => {
  arabic = await nodeTesseract(['ar']);
});

const engine = createMupdfEngine();
async function drawn(name: string, dpi = DPI): Promise<Drawn> {
  const scan = scans.find((one) => one.name === name);
  if (scan === undefined) throw new Error(`There is no scan "${name}"`);
  const bytes = new Uint8Array(await scanPdf(scan).arrayBuffer());
  return engine.renderPage(engine.open(bytesSource(bytes)), 0, dpi / 72);
}
const read = (picture: Drawn): RecognisedPage => {
  const page = readPage(arabic, { page: 0, size: [595, 842], drawn: picture }, 'ar');
  expect(recognisedProblems({ languages: ['ar'], pages: [page] })).toEqual([]);
  return page;
};
const textOf = ({ lines }: RecognisedPage) =>
  lines.map(({ words }) => words.map(({ text }) => text).join(' ')).join('\n');

/** An engine that finds nothing and says what it was given. */
const watchedBy = (sees: (picture: Grey, isNoisy: boolean | undefined) => void) =>
  ({
    canReadNumbers: false,
    read: (picture: Grey, _dpi: number, how?: { readonly isNoisy?: boolean }) => {
      sees(picture, how?.isNoisy);
      return { slant: 0, lines: [] };
    },
  }) as unknown as Tesseract;

/** Turned by half a turn, or by a quarter clockwise. */
function turned({ width, height, pixels }: Drawn, quarters: 1 | 2): Drawn {
  const from = new Uint32Array(pixels.buffer);
  const to = new Uint32Array(from.length);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      to[quarters === 2 ? from.length - 1 - (y * width + x) : x * height + height - 1 - y] =
        from[y * width + x] ?? 0;
  const size = quarters === 2 ? { width, height } : { width: height, height: width };
  return { ...size, pixels: new Uint8ClampedArray(to.buffer) };
}

describe('readPage', () => {
  test.each([
    { ink: 150, paper: 232, noise: 8 },
    { ink: 190, paper: 232, noise: 8 },
    { ink: 210, paper: 232, noise: 8 },
    { ink: 170, paper: 232, noise: 14 },
    { ink: 200, paper: 255, noise: 0 },
  ])('pale print, $ink on $paper with noise of $noise, is read as black print is', async (how) => {
    const page = await drawn('arabic');
    const wanted = textOf(read(page)).split(/\s+/);
    const { lines, unread } = read(pale(page, how));
    const found = new Set(lines.flatMap(({ words }) => words.map(({ text }) => text)));
    expect(wanted.filter((word) => found.has(word)).length / wanted.length).toBeGreaterThan(0.9);
    expect(unread).toBeLessThan(0.1);
  });
  test('print that hardly stands out of the noise costs no time, and black print none either', async () => {
    const page = await drawn('arabic');
    const even = (how: Parameters<typeof pale>[1]) =>
      darkened(evenLight(greyOf(pale(page, how)), DPI), DPI);
    expect(even({ ink: 0, paper: 255, noise: 0 })).toBeUndefined();
    expect(even({ ink: 60, paper: 232, noise: 8 })).toBeUndefined();
    expect(even({ ink: 222, paper: 232, noise: 14 })).toBeUndefined();
    // Paper alone.
    expect(even({ ink: 232, paper: 232, noise: 8 })).toBeUndefined();
    expect(even({ ink: 190, paper: 232, noise: 8 })).toBeDefined();
  });
  test('a crooked page: every word is where it stands on the sheet', async () => {
    const straight = read(await drawn('arabic'));
    const crooked = read(await drawn('arabic-slanted'));
    expect(straight.slant).toBe(0);
    expect(crooked.slant).toBeCloseTo(2.5, 0);
    const middles = ({ lines }: RecognisedPage) =>
      new Map(
        lines.flatMap(({ words }) =>
          words.map(({ text, box: [left, top, right, bottom] }) => [
            text,
            [(left + right) / 2, (top + bottom) / 2] as const,
          ]),
        ),
      );
    const wanted = middles(straight);
    const sheet = { width: 595, height: 842, slant: 2.5 };
    let found = 0;
    for (const [text, middle] of middles(crooked)) {
      const level = wanted.get(text);
      if (level === undefined) continue;
      const [x, y] = onPage(crooked, middle);
      const [wantedX, wantedY] = onPage(sheet, level);
      expect(Math.hypot(x - wantedX, y - wantedY)).toBeLessThan(6);
      found++;
    }
    expect(found).toBeGreaterThan(20);
  });

  test('a page in deep shadow is read with even light', async () => {
    const { width, height, pixels } = await drawn('arabic');
    // Darker to the right, and grey on grey at the end.
    const dark = pixels.map((value, at) =>
      at % 4 === 3 ? 255 : value * (1 - 0.8 * (((at >> 2) % width) / width)) + 15,
    );
    const page = read({ width, height, pixels: dark });
    expect(page.unread).toBeLessThan(UNREAD_LIMIT);
    expect(textOf(page)).toContain('المكتبة العامة');
  });

  test('digits that the Arabic data loses come from the second reading', async () => {
    const text = textOf(read(await drawn('mixed')));
    for (const number of ['15/01/2014', '3,482', '48,000', '6,150', '555-0142'])
      expect(text).toContain(number);
  });

  test('numbers in ٠ to ٩ come from a reader of their own', async () => {
    const text = textOf(read(await drawn('arabic-digits')));
    for (const number of ['١٥/٠١/٢٠١٤', '٣٤٨٢', '٢٧', '٦٩', '١٩٥٨', '٤٨٠٠٠', '٦١٥٠', '٩', '٢١'])
      expect(text.split(/\s/)).toContain(number);
  });

  test('Latin words in an Arabic page are read with Arabic alone, and never become numbers', async () => {
    const text = textOf(read(await drawn('arabic-latin')));
    for (const words of [
      ...['قسم Finance كتابا', 'إلى Islamic Bank في', 'التقرير COVID-19 كما'],
      ...['الوثيقة A76/4 نفسها', 'العنوان library@example.org أو'],
      ...['على Microsoft Word وعلى', 'نظام Koha منذ عام 2014'],
    ])
      expect(text).toContain(words);
    expect(text.match(/\p{Nd}+/gu)).toEqual(['19', '76', '4', '2014', '3', '482', '2015']);
  });

  test('Arabic text has Arabic commas, and a number keeps its own', async () => {
    const text = textOf(read(await drawn('arabic-latin')));
    for (const words of ['الكتاب،', 'والرسالة؟', '3,482', '2015،']) expect(text).toContain(words);
  });

  test('dots above a line, and a piece of a word, are no numbers', () => {
    const at = (text: string, x0: number, y0: number, x1: number, y1: number) => ({
      text,
      confidence: 50,
      bbox: { x0, y0, x1, y1 },
    });
    const line = {
      isLtr: false,
      baseline: { x0: 0, y0: 58, x1: 400, y1: 58 },
      words: [
        { ...at('كتاب', 300, 38, 380, 62), confidence: 95 },
        at('2', 320, 48, 330, 58),
        { ...at('14', 200, 44, 240, 58), confidence: 95 },
        at('١', 100, 20, 107, 23),
      ],
    };
    const picture = { width: 400, height: 100, dots: new Uint8Array(400 * 100).fill(255) };
    const none = {
      hasOneLanguage: true,
      readWords: () => [],
      readNumber: () => ({ text: '', confidence: 0 }),
    };
    const [read] = readAgain(none, { lines: [line], slant: 0 }, picture, DPI);
    expect(read?.words.map(({ text }) => text)).toEqual(['كتاب', '14']);
  });

  test('a line of stray marks is no line of the page', () => {
    const line = (foot: number, words: readonly string[], confidence: number, tall: number) => ({
      isLtr: false,
      baseline: { x0: 0, y0: foot, x1: 600, y1: foot },
      words: words.map((text, at) => {
        const x1 = 590 - 60 * at;
        return { text, confidence, bbox: { x0: x1 - 50, y0: foot - tall, x1, y1: foot } };
      }),
    });
    const whole = ['ابنِ', 'صُبَيرَةَ', 'ووُلِدَت', 'له', 'بها', 'عبدُ', 'اللهِ'];
    const lines = [60, 140, 220].map((foot) => line(foot, whole, 90, 50));
    const said = [...lines.slice(0, 1), line(110, ['و', 'ع', 'ءِ'], 30, 10), ...lines.slice(1)];
    const none: Pick<Tesseract, keyof Tesseract> = {
      canReadNumbers: true,
      hasOneLanguage: true,
      read: () => ({ slant: 0, lines: said }),
      readWords: () => [],
      readNumber: () => ({ text: '', confidence: 0 }),
    };
    const pixels = new Uint8ClampedArray(4 * 600 * 300).fill(255);
    const drawn = { width: 600, height: 300, pixels };
    const page = readPage(none as Tesseract, { page: 0, size: [216, 108], drawn }, 'ar');
    expect(page.lines).toHaveLength(3);
  });

  test.each([1, 2] as const)(
    'a page that lies on its side or its head is not read, and says so (%i)',
    async (quarters) => {
      const picture = turned(await drawn('arabic'), quarters);
      const page = readPage(
        arabic,
        { page: 0, size: quarters === 1 ? [842, 595] : [595, 842], drawn: picture },
        'ar',
      );
      expect(page).toMatchObject({ lines: [], unread: 1, nothing: 'turned' });
    },
  );

  test('a page with every vowel mark gives its text', async () => {
    const page = read(await drawn('arabic-vowelled'));
    expect(page.unread).toBeLessThan(UNREAD_LIMIT);
    expect(isHardToRead(page)).toBe(true);
    const plain = textOf(page).replaceAll(/\p{M}/gu, '');
    for (const word of ['المكتبة', 'بعد', 'سبع', 'ندوات', 'القاعة', 'عن'])
      expect(plain).toContain(word);
  });

  test('a page in letters of another language is not read, and says so', async () => {
    expect(read(await drawn('english'))).toMatchObject({ lines: [], nothing: 'other-letters' });
  });

  test('large print stands where it stands in a smaller picture', async () => {
    const usual = read(await drawn('arabic'));
    const large = read(await drawn('arabic', 3 * DPI));
    expect(textOf(large)).toContain('وكانت أكثرها إقبالا ندوة عن تاريخ');
    const [first, second] = [usual, large].map(({ lines }) => lines.map(({ box }) => box).flat());
    for (const [at, side] of (first ?? []).entries())
      expect(Math.abs(side - (second?.[at] ?? 0))).toBeLessThan(2);
  });

  test('on a page full of specks the cleaner picture is read first, and no specks for words', async () => {
    const seen: { readonly pieces: number; readonly isNoisy: boolean | undefined }[] = [];
    const watched = watchedBy((picture, isNoisy) => {
      seen.push({ pieces: piecesOf(picture), isNoisy });
    });
    const page = pale(await drawn('arabic', DPI * 1.5), { ink: 170, paper: 232, noise: 6 });
    readPage(watched, { page: 0, size: [595, 842], drawn: page }, 'ar');
    // After these two it looks whether the page lies on its side.
    expect(seen.slice(0, 2)).toMatchObject([{ isNoisy: false }, { isNoisy: true }]);
    expect(seen[0]?.pieces).toBeLessThan(1000);
  });

  test('a page with nothing but specks is not given to the engine, and says why', () => {
    const page = readPage(
      watchedBy(() => {
        throw new Error('It was given to the engine');
      }),
      { page: 4, size: [595, 842], drawn: speckled(2480, 3508) },
      'ar',
    );
    expect(page).toMatchObject({ page: 4, lines: [], unread: 1, nothing: 'given-up' });
    expect(recognisedProblems({ languages: ['ar'], pages: [page] })).toEqual([]);
  });

  test('an empty page has nothing left out', () => {
    const pixels = new Uint8ClampedArray(4 * 1653 * 2339).fill(255);
    expect(read({ width: 1653, height: 2339, pixels })).toMatchObject({ lines: [], unread: 0 });
  });
});

test('the lines of a table are looked for only by whoever gives the function for it', async () => {
  const [table] = tables;
  if (table === undefined) throw new Error('There is no table');
  const english = await nodeTesseract(['en']);
  const bytes = new Uint8Array(await tablePdf(table).arrayBuffer());
  const picture = engine.renderPage(engine.open(bytesSource(bytes)), 0, DPI / 72);
  const wanted = { page: 0, size: [595, 842], drawn: picture } as const;
  const plain = readPage(english, wanted, 'en');
  expect(plain).not.toHaveProperty('drawnLines');
  const page = readPage(english, wanted, 'en', drawnLines);
  expect(recognisedProblems({ languages: ['en'], pages: [page] })).toEqual([]);
  const across = page.drawnLines?.filter(
    ([left, top, right, bottom]) => right - left > bottom - top,
  );
  expect(across?.map(([, top]) => Math.round(top / 10) * 10)).toEqual([130, 160, 280]);
  expect(page.drawnLines?.length).toBeGreaterThanOrEqual(5);
  // Lines hold no words, so nothing is missing.
  expect(plain.unread).toBeGreaterThan(UNREAD_LIMIT);
  expect(page.unread).toBeLessThan(0.05);
});
