import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import {
  blocksProblems,
  textOfBlock,
  textOfFurniture,
  type Block,
  type DocumentBlocks,
} from '@pdf-tools/reading';
import { blocksPdf } from '../../../../fixtures/blocks.ts';
import { opened } from '../../../../fixtures/broken-arabic.ts';
import { layouts } from '../../../../fixtures/layouts.ts';
import { imagesPdf } from '../../../../fixtures/images.ts';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import { isBoldName, isItalicName, isSerifName } from './fonts.ts';
import { documentBlocks } from './index.ts';
import { keepsLayout } from './layout.ts';

function read(file: Uint8Array): DocumentBlocks {
  const document = documentBlocks(mupdf, () => opened(file), undefined, {
    layout: keepsLayout,
  });
  expect(blocksProblems(document)).toEqual([]);
  return document;
}
const blocksOf = ({ pages }: DocumentBlocks): Block[] =>
  pages.flatMap(({ sections }) => sections.flatMap(({ blocks }) => [...blocks]));

describe('the layout of a file', () => {
  test('is not there when nobody asks for it', () => {
    const document = documentBlocks(mupdf, () => opened(layouts.letter()));
    expect(document.fonts).toBeUndefined();
    expect(document.furniture).toBeUndefined();
    expect(JSON.stringify(document.pages)).not.toMatch(/"(?:layout|look|font|places)":/);
    expect(blocksOf(document).some(({ kind }) => kind === 'rule')).toBe(false);
  });

  test('a letter: one header and one footer for its pages, and shades in its table', () => {
    const document = read(layouts.letter());
    const [first, second] = document.pages;
    expect(first?.layout?.footer).toBe(second?.layout?.footer);
    const header = document.furniture?.get(first?.layout?.header ?? -1);
    expect(header?.blocks.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining(['picture', 'paragraph', 'rule']),
    );
    const table = blocksOf(document).find((block) => block.kind === 'table');
    const fills = new Set(table?.rows.flat().map(({ look }) => look?.fill));
    expect(fills.size).toBeGreaterThan(1);
  });

  test('the same in Arabic, from the right', () => {
    const document = read(layouts['letter-arabic']());
    expect(document.pages.every(({ layout }) => layout?.footer !== undefined)).toBe(true);
    const table = blocksOf(document).find((block) => block.kind === 'table');
    expect(table?.direction).toBe('rtl');
    const [left, , right] = table?.layout?.box ?? [0, 0, 0, 0];
    expect(right - left).toBeGreaterThan(200);
  });

  test('its fonts have their names, and the widths of the letters as they are typed', () => {
    const { fonts } = read(layouts['letter-arabic']());
    const letters = [...(fonts?.values() ?? [])].flatMap(({ widths }) => [...widths.keys()]);
    expect(letters.length).toBeGreaterThan(20);
    expect(letters.filter((one) => /[\uFB50-\uFDFF\uFE70-\uFEFC]/u.test(one))).toEqual([]);
    // Nobody says of an Arabic font whether it has serifs, and the engine then says yes.
    const arabic = [...(fonts?.values() ?? [])].filter(({ widths }) => widths.has('\u0627'));
    expect(arabic.length).toBeGreaterThan(0);
    expect(arabic.filter(({ isSerif }) => isSerif)).toEqual([]);
    for (const { name } of fonts?.values() ?? []) expect(name).not.toMatch(/^[A-Z]{6}\+/);
  });

  test('a benefits sheet counts its pages, and its table goes on over them', () => {
    const document = read(layouts.benefits());
    const numbers = document.pages.map((page) =>
      textOfFurniture(page, document)
        .filter(({ why }) => why === 'footer')
        .map(({ text }) => /Page (\d+)/.exec(text)?.[1])
        .join(),
    );
    // The first page has no number on it.
    expect(numbers.slice(1)).toEqual(document.pages.slice(1).map((_, at) => String(at + 2)));
    const tables = blocksOf(document).filter((block) => block.kind === 'table');
    expect(tables.some(({ layout }) => layout?.continues === 'table')).toBe(true);
  });

  test('keeps the same words as without it', () => {
    for (const make of [
      ...Object.values(layouts),
      () => blocksPdf({ isArabic: false, isTagged: true }),
      () => blocksPdf({ isArabic: true, isTagged: false }),
    ]) {
      const wordsOf = (document: DocumentBlocks) =>
        document.pages
          .flatMap((page) => [
            ...page.sections.flatMap(({ blocks }) => blocks.map(textOfBlock)),
            ...page.leftOut.map(({ text }) => text),
            ...textOfFurniture(page, document).map(({ text }) => text),
          ])
          .join('\n')
          .replace(/[^\p{L}\p{N}]/gu, '');
      const file = make();
      const sorted = (text: string) => Array.from(text).toSorted().join('');
      const plain = documentBlocks(mupdf, () => opened(file));
      expect(sorted(wordsOf(read(file)))).toBe(sorted(wordsOf(plain)));
    }
  });
});

describe('a picture with holes', () => {
  /** How much each dot of one column of a picture covers, from the top. */
  function coverOf(document: DocumentBlocks, picture: number): number[] {
    const own = document.pictures.get(picture);
    const pixels = new mupdf.Image(own?.bytes ?? new Uint8Array()).toPixmap();
    expect(pixels.getAlpha()).toBe(1);
    // The engine counts the cover among the components.
    const [by, stride] = [pixels.getNumberOfComponents(), pixels.getStride()];
    const all = pixels.getPixels();
    return Array.from({ length: pixels.getHeight() }, (_, y) => all[y * stride + by - 1] ?? 0);
  }

  test('is as clear as its mask says', () => {
    const document = read(imagesPdf());
    const holes = [...document.pictures].filter(([, { type }]) => type === 'image/png');
    const covers = holes.flatMap(([at]) => {
      const pixels = new mupdf.Image(document.pictures.get(at)?.bytes ?? new Uint8Array());
      return pixels.toPixmap().getAlpha() === 1 ? [coverOf(document, at)] : [];
    });
    expect(covers).toHaveLength(1);
    expect(covers[0]?.[0]).toBeGreaterThan(250);
    expect(covers[0]?.at(-1)).toBeLessThan(135);
  });

  test('of one colour, drawn through a stencil, shows the page between', () => {
    const pdf = new PdfBuilder();
    // Four rows of dots that are drawn, and four that are not.
    const bits = Uint8Array.from({ length: 8 }, (_, y) => (y < 4 ? 0 : 255));
    const image = pdf.add(
      '/Type /XObject /Subtype /Image /Width 8 /Height 8 /ImageMask true /BitsPerComponent 1',
      bits,
    );
    pdf.addPage({ images: `/Im0 ${image}`, content: 'q 200 0 0 200 50 400 cm /Im0 Do Q' });
    const cover = coverOf(read(pdf.build()), 0);
    expect(cover[0]).toBeGreaterThan(250);
    expect(cover.at(-1)).toBe(0);
  });
});

test('what a font looks like, by its name', () => {
  const bold = [
    'NHaasGroteskDSPro-95Blk',
    'NHaasGroteskTXPro-75Bd',
    'Univers-77BdCn',
    'Arial-Black',
  ];
  expect(bold.filter((name) => !isBoldName(name))).toEqual([]);
  const plain = ['NHaasGroteskTXPro-55Rg', 'Abduction', 'TimesNewRomanPSMT', 'HelveticaNeue-Lt'];
  expect(plain.filter(isBoldName)).toEqual([]);
  expect(['NHaasGroteskTXPro-76BdIt', 'MyriadPro-It'].every(isItalicName)).toBe(true);
  expect(['ITCGaramond-Book', 'Bits-Regular'].some(isItalicName)).toBe(false);
  const sans = [
    'HelveticaNeueLTStd-Roman',
    'NHaasGroteskDSPro-95Blk',
    'CenturyGothic',
    'Univers-55Roman',
  ];
  expect(sans.filter((name) => isSerifName(name, true))).toEqual([]);
  expect(['TimesNewRomanPSMT', 'CenturySchoolbook'].every((name) => isSerifName(name, false))).toBe(
    true,
  );
});
