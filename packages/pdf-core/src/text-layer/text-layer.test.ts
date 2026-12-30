import { deflateSync } from 'node:zlib';
import * as mupdf from 'mupdf';
import { onPage, type RecognisedText } from '@pdf-tools/reading';
import { describe, expect, test, vi } from 'vitest';
import {
  addScan,
  laidOut,
  layerCase,
  layerCases,
  recognisedAs,
  STUDY_LINE,
} from '../../../../fixtures/text-layer.ts';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import { fixture } from '../../../../fixtures/index.ts';
import { bytesSource, createMupdfEngine, readText } from '../node.ts';
import type { OnProgress } from '../engine.ts';
import { protectionOptions } from '../protection.ts';
import { looksTheSame, onlyLayersDiffer } from './check-file.ts';
import { saysWhatWasRead } from './check-text.ts';
import { addTextLayer, textOnPages } from './index.ts';

vi.setConfig({ testTimeout: 30_000 });
const engine = createMupdfEngine();

function layered(
  file: Uint8Array,
  recognised: RecognisedText,
  password?: string,
  onProgress?: OnProgress,
) {
  const reopen = (bytes: Uint8Array) => opened(bytes, password);
  const saveOptions = protectionOptions(password);
  const input = { open: () => opened(file, password), reopen, saveOptions };
  return addTextLayer(mupdf, input, recognised, onProgress);
}
async function done(file: Uint8Array, recognised: RecognisedText, password?: string) {
  const result = layered(file, recognised, password);
  if (result.outcome !== 'done') throw new Error(JSON.stringify(result));
  return { ...result, bytes: new Uint8Array(await result.file.arrayBuffer()) };
}
const doneCase = (name: string) => {
  const { make, recognised, password } = layerCase(name);
  return done(make(), recognised, password);
};
function textOf(file: Uint8Array, password?: string): readonly string[] {
  const id = engine.open(bytesSource(file), password);
  const { pages } = readText(engine, id);
  engine.close(id);
  return pages;
}
function opened(file: Uint8Array, password?: string): mupdf.PDFDocument {
  const document = mupdf.Document.openDocument(file, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  if (password !== undefined) document.authenticatePassword(password);
  return document;
}
const linesOf = ({ pages }: RecognisedText, at = 0) =>
  (pages[at]?.lines ?? []).map(({ words }) => words.map(({ text }) => text).join(' '));

describe('what was recognised comes out again', () => {
  test('the line with a date, two numbers and a Latin word', async () => {
    const [text] = textOf((await doneCase('arabic')).bytes);
    expect(text?.split('\n')).toContain(STUDY_LINE);
  });

  test.each(['arabic', 'english', 'turned', 'boxes', 'around', 'locked'])(
    '%s: every line of every page',
    async (name) => {
      const { recognised, password } = layerCase(name);
      const { bytes, pages } = await doneCase(name);
      expect(pages).toEqual(recognised.pages.map(({ page }) => page));
      const texts = textOf(bytes, password);
      for (const [at, { page }] of recognised.pages.entries())
        expect(texts[page]?.split('\n'), `page ${String(page)}`).toEqual(linesOf(recognised, at));
    },
  );

  test('slanted pages: every word', async () => {
    const { recognised } = layerCase('slanted');
    const texts = textOf((await doneCase('slanted')).bytes);
    for (const [at] of recognised.pages.entries())
      expect(texts[at]?.split(/\s+/).sort()).toEqual(
        linesOf(recognised, at).join(' ').split(' ').sort(),
      );
  });

  test.each([-1, -0.6, 0.6, 1])('a page that leans by %d degrees: every line', async (slant) => {
    const recognised = recognisedAs(laidOut([STUDY_LINE, STUDY_LINE, STUDY_LINE], { slant }));
    const { bytes } = await done(layerCase('arabic').make(), recognised);
    expect(textOf(bytes)[0]?.split('\n')).toEqual([STUDY_LINE, STUDY_LINE, STUDY_LINE]);
  });

  test('digits of both kinds, vowel marks and brackets', async () => {
    const lines = textOf((await doneCase('hard')).bytes)[0]?.split('\n');
    expect(lines).toEqual(linesOf(layerCase('hard').recognised));
  });

  test('a percent sign stands behind its number, wherever that is in a line', async () => {
    const { bytes } = await doneCase('percent');
    expect(textOf(bytes)[0]?.split('\n')).toEqual(linesOf(layerCase('percent').recognised));
  });

  test('letters that need two units in UTF-16', async () => {
    const recognised = recognisedAs(laidOut(['The clef \u{1D11E} and \u{20BB7} here']));
    const { bytes } = await done(layerCase('english').make(), recognised);
    // Asked of the engine itself: its walk through letters cuts them to 16 bits, and pdf-to-text uses that.
    const text = opened(bytes).loadPage(0).toStructuredText('').asText();
    expect(text).toContain('clef \u{1D11E} and \u{20BB7} here');
  });
});

describe('the words lie on the print', () => {
  /** Found by the search of the engine, on the page as it shows. */
  test.each(['arabic', 'turned', 'boxes', 'slanted'])('%s', async (name) => {
    const { recognised } = layerCase(name);
    const document = opened((await doneCase(name)).bytes);
    for (const read of recognised.pages) {
      const words = read.lines.flatMap((line) => line.words);
      const word = words.find(({ text }) => text === 'Koha' || text === '48,000');
      const [quad] = document.loadPage(read.page).search(word?.text ?? '', '')[0] ?? [];
      if (word === undefined || quad === undefined) throw new Error('Not found');
      const [left, top, right, bottom] = word.box;
      const [x, y] = onPage(read, [(left + right) / 2, (top + bottom) / 2]);
      const across = (quad[0] + quad[2] + quad[4] + quad[6]) / 4;
      const down = (quad[1] + quad[3] + quad[5] + quad[7]) / 4;
      // A line that leans a little stands level, at most half its height of 14 points from the print.
      expect(Math.hypot(across - x, down - y)).toBeLessThan(name === 'slanted' ? 7 : 2);
      const wide = Math.hypot(quad[2] - quad[0], quad[3] - quad[1]);
      expect(Math.abs(wide - (right - left))).toBeLessThan(2);
    }
  });
});

/** Of the sign that a search finds: its lower edge, and its upper one, on the page. */
function heightOf(file: Uint8Array, text: string): readonly [number, number] {
  const [quad] = opened(file).loadPage(0).search(text, '')[0] ?? [];
  if (quad === undefined) throw new Error('Not found');
  return [quad[1], quad[7]];
}

test('words that were taken for one line, but stand above each other, stay where they are', async () => {
  const page = laidOut(['One word far above the others']);
  const [line] = page.lines;
  if (line === undefined) throw new Error('No line');
  const words = line.words.map((word, at) =>
    at === 0 ? { ...word, box: [40, 20, 58, 34] as const } : word,
  );
  const stacked = { ...line, box: [40, 20, line.box[2], line.box[3]] as const, words };
  const recognised = recognisedAs({ ...page, lines: [stacked] });
  const { bytes } = await done(layerCase('english').make(), recognised);
  const [top, bottom] = heightOf(bytes, 'One');
  expect(top).toBeGreaterThan(14);
  expect(bottom).toBeLessThan(40);
});

test('a small sign high above the line passes the check', () => {
  const page = laidOut(['The reader ’ and more']);
  const [line] = page.lines;
  if (line === undefined) throw new Error('No line');
  const words = line.words.map((word) =>
    word.text === '’'
      ? { ...word, box: [word.box[0], word.box[1], word.box[2], word.box[1] + 1] as const }
      : word,
  );
  const recognised = recognisedAs({ ...page, lines: [{ ...line, words }] });
  expect(layered(layerCase('english').make(), recognised).outcome).toBe('done');
});

test('a sign has a height, or PDFium leaves out all text of pages turned by a quarter', async () => {
  const { bytes } = await doneCase('arabic');
  const [top, bottom] = heightOf(bytes, 'Koha');
  expect(bottom - top).toBeGreaterThan(10);
  // In the font itself too, which is what PDFium asks: the lower and upper edge of its first sign.
  const font = opened(bytes)
    .findPage(0)
    .get('Resources', 'Font', 'Unseen', 'DescendantFonts', 0, 'FontDescriptor', 'FontFile2');
  const file = Buffer.from(font.readStream().asUint8Array());
  const sign = file.readUInt32BE(file.indexOf('glyf') + 8);
  expect([file.readInt16BE(sign + 4), file.readInt16BE(sign + 8)]).toEqual([-200, 800]);
});

describe('nothing else changes', () => {
  test.each(layerCases.map((one) => [one.name, one] as const))(
    '%s: every page looks the same to the pixel',
    async (_, { make, recognised, password }) => {
      const before = make();
      const { bytes } = await done(before, recognised, password);
      const [one, other] = [opened(before, password), opened(bytes, password)];
      for (let at = 0; at < one.countPages(); at++) {
        const [first, second] = [one, other].map((document) =>
          Buffer.from(
            document
              .loadPage(at)
              .toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceRGB, false)
              .getPixels(),
          ),
        );
        expect(first?.equals(second ?? Buffer.alloc(0))).toBe(true);
      }
    },
  );

  test('a page with text of its own keeps its content byte for byte, and is named', async () => {
    const { make, recognised } = layerCase('mixed-pages');
    const before = make();
    const { bytes, ...result } = await done(before, recognised);
    expect(result).toMatchObject({ pages: [0], hadText: [2], hadLayer: [1], withoutWords: [3, 4] });
    const [one, other] = [opened(before), opened(bytes)];
    for (const page of [1, 2, 3, 4]) {
      const [own, copy] = [one.findPage(page), other.findPage(page)];
      expect(copy.toString()).toBe(own.toString());
      const [had, has] = [own, copy].map((from) =>
        Buffer.from(from.get('Contents').readStream().asUint8Array()),
      );
      expect(has?.equals(had ?? Buffer.alloc(0))).toBe(true);
    }
  });

  test('words that the page writes itself are not written twice', async () => {
    const [text] = textOf((await doneCase('mixed-pages')).bytes);
    expect(text?.match(/Page/g)).toHaveLength(1);
    expect(text).toContain('Report on the library');
  });

  test('links, bookmarks, fields and notes stay', async () => {
    const document = opened((await doneCase('around')).bytes);
    const page = document.loadPage(0);
    expect(page.getLinks()).toHaveLength(1);
    expect(page.getWidgets().map((field) => field.getValue())).toEqual(['Sample value']);
    expect(page.getAnnotations().map((note) => note.getContents())).toEqual(['A note']);
    expect(document.loadOutline()?.map(({ title, page }) => [title, page])).toEqual([
      ['الفصل الأول', 1],
    ]);
  });

  test('a file with a password keeps it', async () => {
    const { bytes } = await doneCase('locked');
    expect(opened(bytes).needsPassword()).toBe(true);
    expect(opened(bytes).authenticatePassword('secret')).not.toBe(0);
  });

  test('pages that share their resources, or get them from above, do not get a font too many', async () => {
    const document = opened(layerCase('locked').make(), 'secret');
    const [first, second] = [document.findPage(0), document.findPage(1)];
    first.get('Parent').put('Resources', first.get('Resources'));
    second.put('Contents', first.get('Contents'));
    for (const page of [first, second]) page.delete('Resources');
    const file = document.saveToBuffer('encrypt=none').asUint8Array().slice();
    const copy = opened((await done(file, layerCase('locked').recognised)).bytes);
    expect(copy.findPage(0).get('Resources').isNull()).toBe(true);
    expect(copy.findPage(0).get('Contents').isStream()).toBe(true);
    expect(copy.findPage(1).get('Resources', 'Font', 'Unseen').isDictionary()).toBe(true);
    expect(copy.findPage(1).get('Resources', 'XObject', 'Im').isStream()).toBe(true);
  });

  test('a signature is forgotten, and the result says so', async () => {
    const pdf = new PdfBuilder();
    const field = pdf.add(
      '<< /Type /Annot /Subtype /Widget /F 4 /Rect [9 9 99 33] /FT /Sig /T (s) /V << /Type /Sig >> >>',
    );
    addScan(pdf, { entries: `/Annots [${field}]` });
    pdf.catalogue.push(`/AcroForm << /SigFlags 3 /Fields [${field}] >>`);
    const { bytes, wasSigned } = await done(pdf.build(), layerCase('english').recognised);
    expect(wasSigned).toBe(true);
    const form = opened(bytes).getTrailer().get('Root', 'AcroForm');
    expect(form.get('SigFlags').isNull()).toBe(true);
    expect((await doneCase('english')).wasSigned).toBe(false);
  });

  test('what the engine writes in another way, and means the same', async () => {
    const pdf = new PdfBuilder();
    // One bit for each pixel, two pixels in a row: the other six of each byte are nothing.
    const small = pdf.add(
      '/Type /XObject /Subtype /Image /Width 2 /Height 2 /BitsPerComponent 1 /ColorSpace /DeviceGray',
      Buffer.from([0x00, 0x00]),
    );
    const listed = pdf.add(
      '/Type /XObject /Subtype /Image /Width 1 /Height 1 /BitsPerComponent 8 ' +
        '/ColorSpace /DeviceGray /Filter [/FlateDecode] /DecodeParms [<< >>]',
      deflateSync(Buffer.from([90])),
    );
    addScan(pdf, { entries: `/Tabs /S /StructParents 7 /Small ${small} /Listed ${listed}` });
    // A page that gets its resources from above has one entry more afterwards, so all of them move.
    const document = opened(pdf.build());
    const page = document.findPage(0);
    page.get('Parent').put('Resources', page.get('Resources'));
    page.delete('Resources');
    const file = document.saveToBuffer('').asUint8Array().slice();
    expect((await done(file, layerCase('arabic').recognised)).pages).toEqual([0]);
  });

  test('a file whose objects are packed', async () => {
    const pdf = new PdfBuilder();
    addScan(pdf);
    const { recognised } = layerCase('arabic');
    const { bytes } = await done(pdf.buildPacked(), recognised);
    expect(textOf(bytes)[0]?.split('\n')).toEqual(linesOf(recognised));
  });
});

describe('which pages have text', () => {
  const statesOf = (file: Uint8Array) => textOnPages(mupdf, opened(file));

  test('a scan with a number is a scan, one with a layer is not', () => {
    const states = ['few', 'layer', 'text', 'none', 'few'];
    expect(statesOf(layerCase('mixed-pages').make())).toEqual(states);
    expect(statesOf(fixture('scanned').make())).toEqual(['none', 'none']);
    expect(statesOf(fixture('plain').make())).toEqual(['text', 'text', 'text']);
  });

  test('many letters over a large picture are text of the page', () => {
    const pdf = new PdfBuilder();
    addScan(pdf, { content: `BT /F 11 Tf 50 700 Td (${'letters '.repeat(20)}) Tj ET` });
    expect(statesOf(pdf.build())).toEqual(['text']);
  });

  test('what we wrote is a layer, so a second time there is nothing to do', async () => {
    const { recognised } = layerCase('arabic');
    const { bytes } = await doneCase('arabic');
    expect(statesOf(bytes)).toEqual(['layer']);
    expect(layered(bytes, recognised)).toEqual({
      outcome: 'nothing',
      hadText: [],
      hadLayer: [0],
      withoutWords: [],
    });
  });
});

describe('the check of the result', () => {
  const both = async (name: string, change: (after: mupdf.PDFDocument) => void) => {
    const { make, recognised } = layerCase(name);
    const [before, after] = [opened(make()), opened((await doneCase(name)).bytes)];
    change(after);
    const read = recognised.pages[0];
    if (read === undefined) throw new Error('No page');
    return { before, after, read };
  };
  const layerOf = (document: mupdf.PDFDocument, page = 0) =>
    document.findPage(page).get('Contents', 0);
  const rewrite = (document: mupdf.PDFDocument, change: (content: string) => string) => {
    const layer = layerOf(document);
    const content = Buffer.from(layer.readStream().asUint8Array()).toString('latin1');
    const changed = change(content);
    expect(changed).not.toBe(content);
    layer.writeStream(changed);
  };
  const says = async (change: (content: string) => string) => {
    const { before, after, read } = await both('arabic', (document) => {
      rewrite(document, change);
    });
    return saysWhatWasRead(mupdf, before.loadPage(0), after.loadPage(0), read);
  };
  const hex = (text: string) =>
    Array.from(text, (letter) => letter.charCodeAt(0).toString(16).padStart(4, '0')).join('');
  const turned = (text: string) => Array.from(text).reverse().join('');

  test('the layer as we write it says what was recognised', async () => {
    expect(await says((content) => `${content} `)).toBe(true);
  });

  test.each([
    ['a word as it is typed', hex(turned('مكتبة')), hex('مكتبة')],
    ['a number from the right', hex('2014 '), hex('4102 ')],
    ['another letter', hex('Koha'), hex('Kohb')],
    ['a letter less', hex('Koha'), hex('Koh')],
    ['no space after a word', hex('Koha '), hex('Koha')],
  ])('%s is found', async (_, right, wrong) => {
    expect(await says((content) => content.replace(right, wrong))).toBe(false);
  });

  test('a word that is missing, twice there or in another place is found', async () => {
    const line = new RegExp(`^.*${hex('Koha')}.*$`, 'm');
    expect(await says((content) => content.replace(line, ''))).toBe(false);
    expect(await says((content) => content.replace(line, '$&\n$&'))).toBe(false);
    expect(
      await says((content) => content.replace(line, (own) => own.replace(/(\S+) Tm/, '300 Tm'))),
    ).toBe(false);
  });

  test('a page that looks different is found', async () => {
    const { before, after } = await both('arabic', (document) => {
      rewrite(document, (content) => `${content} 0 0 1 rg 10 10 1 1 re f`);
      const contents = document.findPage(0).get('Contents');
      contents.push(contents.get(0));
    });
    expect(looksTheSame(mupdf, before.loadPage(0), after.loadPage(0))).toBe(false);
  });

  test('anything else that changed is found', async () => {
    const isSame = async (change: (after: mupdf.PDFDocument) => void) => {
      const { before, after } = await both('around', change);
      return onlyLayersDiffer(before, after, [1]);
    };
    expect(await isSame(() => undefined)).toBe(true);
    const root = (document: mupdf.PDFDocument) => document.getTrailer().get('Root');
    const changes: readonly ((after: mupdf.PDFDocument) => void)[] = [
      (after) => {
        root(after).get('Outlines', 'First').put('Title', after.newString('Other'));
      },
      (after) => {
        root(after).delete('AcroForm');
      },
      (after) => {
        after.findPage(0).get('Annots').delete(0);
      },
      (after) => {
        after.findPage(0).get('Contents').writeStream('q Q');
      },
      // On the page with the layer too: its own content, its resources, and a second new thing.
      (after) => {
        after.findPage(1).get('Contents').delete(1);
      },
      (after) => {
        after.findPage(1).get('Resources', 'XObject').delete('Im');
      },
      (after) => {
        after
          .findPage(1)
          .get('Resources', 'Font')
          .put('More', after.addObject({ Type: 'Font' }));
      },
      (after) => {
        after.findPage(0).put('Extra', after.addObject({ Type: 'More' }));
      },
    ];
    for (const change of changes) expect(await isSame(change)).toBe(false);
  });
});

test('what breaks the contract, or fits no page, makes no file', () => {
  const file = layerCase('english').make();
  const wrong = [
    ['No such page', recognisedAs(laidOut(['Two words'], { page: 1 }))],
    ['Not the size', recognisedAs(laidOut(['Two words'], { width: 842, height: 595 }))],
    ['Not as the contract', { languages: [], pages: [laidOut(['Two words'], { width: 0 })] }],
  ] as const;
  for (const [reason, recognised] of wrong) expect(() => layered(file, recognised)).toThrow(reason);
});

test('nothing recognised makes no file', () => {
  const result = layered(layerCase('english').make(), recognisedAs(laidOut([])));
  expect(result).toMatchObject({ outcome: 'nothing', withoutWords: [0] });
});

test('progress only grows, and ends at the end', () => {
  const { make, recognised } = layerCase('turned');
  const said: number[] = [];
  layered(make(), recognised, undefined, (share) => said.push(share));
  expect(said).toEqual(said.toSorted((one, other) => one - other));
  expect(said.at(-1)).toBe(1);
});
