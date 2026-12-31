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
import { FontStore, isBoldName, isItalicName, isSerifName } from './fonts.ts';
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

/** A photo over the page that a mask of the same size lets through in part, with a text on it. */
function behindMask(): Uint8Array {
  const document = new mupdf.PDFDocument();
  const pictureOf = (space: mupdf.ColorSpace, colours: number) => {
    const pixmap = new mupdf.Pixmap(space, [0, 0, 100, 100], false);
    const pixels = pixmap.getPixels();
    for (let at = 0; at < pixels.length; at++) pixels[at] = at % colours;
    return document.addImage(new mupdf.Image(pixmap));
  };
  const formOf = (image: mupdf.PDFObject) =>
    document.addStream('300.4 0 0 300.4 50 50 cm /I Do', {
      ...{ Type: 'XObject', Subtype: 'Form', BBox: [60.3, 60.3, 340.6, 340.6] },
      ...{ Group: { S: 'Transparency', CS: 'DeviceGray' }, Resources: { XObject: { I: image } } },
    });
  const mask = formOf(pictureOf(mupdf.ColorSpace.DeviceGray, 7));
  const photo = formOf(pictureOf(mupdf.ColorSpace.DeviceRGB, 251));
  const state = { Type: 'ExtGState', SMask: { Type: 'Mask', S: 'Luminosity', G: mask } };
  const resources = {
    ...{ ExtGState: { M: state }, XObject: { P: photo } },
    Font: { F: { Type: 'Font', Subtype: 'Type1', BaseFont: 'Helvetica' } },
  };
  const text = 'BT /F 12 Tf 72 700 Td (A text of the page) Tj ET';
  document.insertPage(
    -1,
    document.addPage([0, 0, 612, 792], 0, resources, `q /M gs /P Do Q ${text}`),
  );
  return document.saveToBuffer('').asUint8Array().slice();
}

/** As Word writes a formula: each letter is named four times, by the lower half of its number (U+1D436). */
function formula(name: string): Uint8Array {
  const document = new mupdf.PDFDocument();
  const table = [
    '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapType 2 def',
    '1 begincodespacerange <00> <FF> endcodespacerange',
    '1 beginbfchar <41> <D436D436D436D436> endbfchar endcmap end end',
  ].join('\n');
  const font = document.addObject({ Type: 'Font', Subtype: 'Type1', BaseFont: name });
  font.put('ToUnicode', document.addStream(table, {}));
  const text = 'BT /F 12 Tf 72 700 Td (xAyAz) Tj ET';
  document.insertPage(-1, document.addPage([0, 0, 612, 792], 0, { Font: { F: font } }, text));
  return document.saveToBuffer('').asUint8Array().slice();
}

/** A large white mark with holes, on a dark area or on the paper alone. */
function whiteMark(ground: string): Uint8Array {
  const document = new mupdf.PDFDocument();
  const [wide, high] = [900, 400];
  const colours = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, wide, high], false);
  const holes = new mupdf.Pixmap(mupdf.ColorSpace.DeviceGray, [0, 0, wide, high], false);
  const [pixels, cover] = [colours.getPixels(), holes.getPixels()];
  // Of many colours, or it would be kept as a drawing.
  for (let at = 0; at < pixels.length; at++) pixels[at] = 200 + (((at * at) % 7919) % 55);
  for (let at = 0; at < cover.length; at++) cover[at] = at % wide < 450 ? 255 : 0;
  const image = document.addImage(new mupdf.Image(colours));
  image.put('SMask', document.addImage(new mupdf.Image(holes)));
  const resources = {
    XObject: { I: image },
    Font: { F: { Type: 'Font', Subtype: 'Type1', BaseFont: 'Helvetica' } },
  };
  const text = 'BT /F 12 Tf 72 700 Td (A text of the page) Tj ET';
  const mark = 'q 300 0 0 133 100 300 cm /I Do Q';
  document.insertPage(
    -1,
    document.addPage([0, 0, 612, 792], 0, resources, `${ground} ${text} ${mark}`),
  );
  return document.saveToBuffer('').asUint8Array().slice();
}

describe('the layout of a file', () => {
  test('a mask is no picture of the page, and what it lets through is seen in part', () => {
    const document = read(behindMask());
    const pictures = blocksOf(document).filter((block) => block.kind === 'picture');
    expect(pictures).toHaveLength(1);
    const [own] = document.pictures.values();
    expect(own?.type).toBe('image/png');
  });

  test('a white mark on a dark area keeps its holes, or it would be a white box', () => {
    const typeOf = (ground: string) => {
      const document = read(whiteMark(ground));
      const mark = blocksOf(document).find((own) => own.kind === 'picture' && own.box[0] === 100);
      return document.pictures.get(mark?.kind === 'picture' ? mark.picture : -1)?.type;
    };
    expect(typeOf('0 0.13 0.28 rg 0 0 612 792 re f')).toBe('image/png');
    // On the paper the smaller file will do.
    expect(typeOf('')).toBe('image/jpeg');
  });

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

  // Without this, columns of code were written in a font that is wider than its cells.
  test.each([
    ['a narrow letter as wide as the others', 'fabcde', () => 0.6, true],
    ['a narrow letter is narrower', 'fabcde', (at: string) => (at === 'f' ? 0.3 : 0.6), false],
    ['no narrow letter was seen', 'abdegh', () => 0.6, false],
    ['digits, which are alike in most fonts', '0123456789', () => 0.5, false],
  ])('whether every letter of a font is as wide as the next: %s', (_, letters, wide, isMono) => {
    const store = new FontStore();
    const font = {
      ...{ pointer: 1, getName: () => 'Plain-Regu', isSerif: () => false, isMono: () => false },
    } as unknown as mupdf.Font;
    for (const letter of letters)
      store.add(font, { isBold: false, isItalic: false }, letter, 10, [0, 0, wide(letter) * 10, 0]);
    expect([...store.fonts.values()].map((facts) => facts.isMono)).toEqual([isMono]);
  });

  test('a letter of a formula is itself, and once', () => {
    const textOf = (document: DocumentBlocks) => blocksOf(document).map(textOfBlock).join();
    const letter = String.fromCodePoint(0x1d436);
    expect(textOf(read(formula('CambriaMath')))).toBe(`x${letter}y${letter}z`);
    // In any other font it is a letter of Korean, and the text alone is as it always was.
    const korean = String.fromCodePoint(0xd436);
    expect(textOf(read(formula('Helvetica')))).toContain(korean);
    const plain = documentBlocks(mupdf, () => opened(formula('CambriaMath')));
    expect(textOf(plain)).toContain(korean);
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

  test('a bill: what nobody can draw in Word is a picture, once, and its text stays text', () => {
    const document = read(layouts.bill());
    // The mark of both pages, the boxes to tick, and the bars.
    expect(document.pictures.size).toBe(3);
    const header = document.furniture?.get(document.pages[0]?.layout?.header ?? -1);
    const [mark] = header?.blocks.filter((block) => block.kind === 'picture') ?? [];
    expect(mark).toMatchObject({ stands: 'behind' });
    expect(mark?.box.map(Math.round)).toEqual([64, 34, 104, 74]);
    const texts = document.pages.map(({ sections }) =>
      sections.flatMap(({ blocks }) => blocks.map(textOfBlock)).join('\n'),
    );
    expect(texts[0]).toContain('Paid with a card');
    expect(texts[1]).toMatch(/81[^]*July.*October/);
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

test('what a font looks like, by its name', () => {
  const bold = [
    'NHaasGroteskDSPro-95Blk',
    'NHaasGroteskTXPro-75Bd',
    'Univers-77BdCn',
    'Arial-Black',
    'FranklinGothicLTPro-CnDm',
    'FranklinGothicLTPro-Heav',
    'FranklinGothic-Demi',
  ];
  expect(bold.filter((name) => !isBoldName(name))).toEqual([]);
  const plain = [
    'NHaasGroteskTXPro-55Rg',
    'FranklinGothicLTPro-Md',
    'AcademicaSans',
    'Abduction',
    'TimesNewRomanPSMT',
    'HelveticaNeue-Lt',
  ];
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
