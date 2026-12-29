import { deflateSync } from 'node:zlib';
import type { PDFObject } from 'mupdf';
import { describe, expect, test } from 'vitest';
import { arabicLines } from '../../../../fixtures/arabic.ts';
import {
  brokenArabicPdf,
  brokenKind,
  brokenKinds,
  opened,
} from '../../../../fixtures/broken-arabic.ts';
import { sfnt, tablesOf } from '../../../../fixtures/font-list.ts';
import { fixture } from '../../../../fixtures/index.ts';
import { bytesSource, createMupdfEngine, readText } from '../node.ts';

const engine = createMupdfEngine();
const LINES = arabicLines.map(({ source }) => source);

const made = (name: string, pages?: number) => brokenArabicPdf(brokenKind(name), pages);

function reportOf(file: Uint8Array, password?: string) {
  const id = engine.open(bytesSource(file), password);
  const report = engine.arabicReport(id);
  engine.close(id);
  return report;
}

async function repaired(file: Uint8Array, password?: string) {
  const id = engine.open(bytesSource(file), password);
  const result = engine.repairArabic(id);
  engine.close(id);
  if (result.outcome !== 'done') throw new Error(`No file: ${JSON.stringify(result)}`);
  return { ...result, bytes: new Uint8Array(await result.file.arrayBuffer()) };
}

const textOf = (file: Uint8Array, password?: string) => {
  const id = engine.open(bytesSource(file), password);
  const { pages } = readText(engine, id);
  engine.close(id);
  return pages.join('\n');
};
/** Lines that come out as a person reads them. */
const rightLines = (file: Uint8Array) => {
  const read = textOf(file)
    .split('\n')
    .map((line) => line.trim());
  return LINES.filter((line) => read.includes(line)).length;
};
/** What the table of the font of the page says, sign by sign. */
const entries = (file: Uint8Array) => {
  const table = opened(file).findPage(0).get('Resources', 'Font', 'F', 'ToUnicode');
  const text = Buffer.from(table.readStream().asUint8Array()).toString('latin1');
  const [, lines = ''] = text.split('beginbfchar');
  return [...lines.matchAll(/^<(\w+)> <(\w+)>$/gm)].map(([, , letters = '']) =>
    String.fromCharCode(...(letters.match(/.{4}/g) ?? []).map((unit) => parseInt(unit, 16))),
  );
};

describe('the made files', () => {
  /** Right lines of 7, before and after. Two have vowel marks at an edge, a known limit. */
  test.each([
    ['usual', 5, 5],
    ['no-table', 0, 5],
    ['no-table-names', 0, 5],
    ['wrong-letter', 1, 5],
    ['lost-letter', 3, 5],
    ['digits', 4, 5],
    ['apart', 0, 0],
    ['from-right', 7, 7],
    ['office', 5, 5],
    ['printed', 5, 5],
  ])('%s: %i lines are right before, and %i after', async (name, before, after) => {
    const file = made(name);
    expect(rightLines(file)).toBe(before);
    expect(rightLines((await repaired(file)).bytes)).toBe(after);
  });

  test.each(['one-sign', 'shapes', 'no-table-nothing', 'office-no-table'])(
    '%s: there is nothing to repair',
    (name) => {
      const file = made(name);
      expect(reportOf(file).repairs).toBe(0);
      const id = engine.open(bytesSource(file));
      expect(engine.repairArabic(id)).toEqual({ outcome: 'nothing' });
    },
  );

  test('a second repair finds nothing more', async () => {
    for (const { name } of brokenKinds) {
      const { repairs } = reportOf(made(name));
      if (repairs === 0) continue;
      expect(reportOf((await repaired(made(name))).bytes).repairs, name).toBe(0);
    }
  });
});

describe('what is written', () => {
  test('a pair of letters becomes the one sign that Unicode has for it', async () => {
    const before = made('usual');
    expect(entries(before)).toContain('لا');
    const { bytes, repairs, fonts } = await repaired(before);
    expect(entries(bytes)).not.toContain('لا');
    expect(entries(bytes)).toContain('\uFEFB');
    // Four in the lines: in "for the test", "no", and twice in "now".
    expect([repairs, fonts]).toEqual([4, 1]);
    // Everything else is written as it was.
    expect(entries(bytes).length).toBe(entries(before).length);
  });

  test('where the list of a font contradicts itself, the entry stays', async () => {
    const before = made('contradiction');
    const wrong = entries(before).filter((letters) => letters === 'ك').length;
    const { bytes } = await repaired(before);
    expect(entries(bytes).filter((letters) => letters === 'ك')).toHaveLength(wrong);
  });

  test('a digit that Arabic and Persian draw alike is of the kind that the others with its font are', async () => {
    const line = 'الصفحة ١٢٣ من ٤٥٦';
    const before = made('digits');
    expect(textOf(before)).toContain('الصفحة 123 من 456');
    expect(textOf((await repaired(before)).bytes)).toContain(line);

    // Without a 4, 5 or 6 nothing says which is meant, and the number stays as it is, whole.
    const document = opened(before);
    const font = document.findPage(0).get('Resources', 'Font', 'F');
    const table = font.get('ToUnicode').readStream().asString();
    const signs = [...table.matchAll(/<(\w+)> <003[456]>/g)].map(([, sign = '']) => sign);
    expect(signs.length).toBeGreaterThan(3);
    const content = document.findPage(0).get('Contents');
    const drawn = content.readStream().asString();
    content.writeStream(signs.reduce((text, sign) => text.replaceAll(`<${sign}>`, '<>'), drawn));
    const { bytes } = await repaired(document.saveToBuffer('').asUint8Array().slice());
    expect(textOf(bytes)).toContain('الصفحة 123 من');
  });

  test('a second space that no page writes goes, and the one in use stays', async () => {
    const document = opened(made('usual'));
    const table = document.findPage(0).get('Resources', 'Font', 'F', 'ToUnicode');
    const text = Buffer.from(table.readStream().asUint8Array()).toString('latin1');
    // As in the reports of the WIPO: a filler for each number that no sign of the page has.
    const more = '2 beginbfchar\n<0001> <0020>\n<0002> <0041>\nendbfchar\nendcmap';
    table.writeStream(text.replace('endcmap', more));
    const { bytes } = await repaired(document.saveToBuffer('').asUint8Array().slice());
    const letters = entries(bytes);
    expect(letters.filter((one) => one === ' ')).toHaveLength(1);
    expect(letters).toContain('A');
    expect(textOf(bytes)).toContain(LINES[0]);
  });

  test('nothing in the file leads to the old table', async () => {
    const document = opened((await repaired(made('wrong-letter'))).bytes);
    const objects = Array.from({ length: document.countObjects() - 1 }, (_, at) =>
      document.newIndirect(at + 1),
    );
    const tables = objects.filter(
      (object) => object.isStream() && object.readStream().asString().includes('beginbfchar'),
    );
    expect(tables).toHaveLength(1);
  });

  test('fonts that share one table each get their own', async () => {
    const document = opened(made('usual'));
    const fonts = document.findPage(0).get('Resources', 'Font');
    const font = fonts.get('F');
    const other = document.addObject(document.newDictionary());
    font.forEach((value, key) => {
      other.put(key, value);
    });
    fonts.put('G', other);
    const text = 'BT /G 18 Tf 60 300 Td';
    const page = document.findPage(0);
    const content = page.get('Contents').readStream().asString();
    page.put(
      'Contents',
      document.addStream(`${content}\n${content.replace(/BT \/F 18 Tf/, text)}`, {}),
    );
    const file = document.saveToBuffer('').asUint8Array().slice();
    const { bytes, fonts: count } = await repaired(file);
    expect(count).toBe(2);
    expect(entries(bytes)).toContain('\uFEFB');
  });
});

describe('a label that says what the table says already', () => {
  const LABEL = /\/Span <<\/ActualText <\w+>>> BDC\n/g;
  const contentOf = (file: Uint8Array) =>
    opened(file).findPage(0).get('Contents').readStream().asString();
  /** The made file with another content, or with more changed. */
  const changed = (
    change: (content: string) => string,
    more: (document: ReturnType<typeof opened>) => void = () => undefined,
    kind = 'printed',
  ) => {
    const document = opened(made(kind));
    const content = document.findPage(0).get('Contents');
    content.writeStream(change(content.readStream().asString()));
    more(document);
    return document.saveToBuffer('').asUint8Array().slice();
  };

  test('goes, and nothing else of the page', async () => {
    const before = contentOf(made('printed'));
    const count = before.match(LABEL)?.length ?? 0;
    expect(count).toBeGreaterThan(100);
    const { bytes, repairs, fonts } = await repaired(made('printed'));
    expect([repairs, fonts]).toEqual([count, 1]);
    const words = (text: string) => text.split(/\s+/).join(' ');
    expect(words(contentOf(bytes))).toBe(words(before.replace(LABEL, '').replaceAll('EMC', '')));
  });

  test('leaves the table with letters, for programs that would copy the shapes', async () => {
    expect(entries(made('printed'))).toContain('\uFEE3');
    const { bytes } = await repaired(made('printed'));
    expect(entries(bytes)).toContain('م');
    // A pair stays the one sign that Unicode has for it.
    expect(
      entries(bytes).filter((letters) => /[\uFB50-\uFDFF\uFE70-\uFEF4]/.test(letters)),
    ).toEqual([]);
    expect(entries(bytes)).toContain('\uFEFB');
  });

  test('is shown in the report as Chrome copies such words', () => {
    const { examples } = reportOf(made('printed'));
    expect(examples.length).toBeGreaterThan(2);
    for (const { before, after } of examples)
      expect(before).toBe(Array.from(after).reverse().join(''));
  });

  test('goes from a form too', async () => {
    const file = changed(
      () => '/Fm Do',
      (document) => {
        const page = document.findPage(0);
        const form = document.addStream(contentOf(made('printed')), {
          Type: document.newName('XObject'),
          Subtype: document.newName('Form'),
          BBox: [0, 0, 612, 792],
          Resources: page.get('Resources'),
        });
        page.put('Resources', { XObject: { Fm: form } });
      },
    );
    const { bytes } = await repaired(file);
    const form = opened(bytes).findPage(0).get('Resources', 'XObject', 'Fm');
    expect(form.readStream().asString()).not.toContain('ActualText');
  });

  /** Labels that have to stay, by what is done to each of the made ones. */
  test.each([
    ['says something else', (text: string) => text.replace(/<FEFF\w+>/g, '<FEFF0698>')],
    ['has more in it', (text: string) => text.replaceAll('>>> BDC', '> /MCID 0 >> BDC')],
    ['stands around two signs', (text: string) => text.replace(/(<\w+> Tj)\nEMC/g, '$1 $1\nEMC')],
    [
      'stands around another',
      (text: string) => text.replace(LABEL, '$&$&').replaceAll('EMC', 'EMC EMC'),
    ],
    ['stands around a line', (text: string) => text.replaceAll('\nEMC', ' 0 0 m 9 9 l S\nEMC')],
    ['does not end', (text: string) => text.replaceAll('EMC', '')],
  ])('stays when it %s', (_, change) => {
    expect(reportOf(changed(change))).toMatchObject({ repairs: 0, fonts: 0, unreadable: 0 });
  });

  test('stays when two pages read the same content with other fonts', () => {
    const file = changed(
      (text) => text,
      (document) => {
        const page = document.findPage(0);
        const other = document.addObject(document.newDictionary());
        page.get('Resources', 'Font', 'F').forEach((value, key) => {
          other.put(key, value);
        });
        const resources = { Font: { F: other } };
        document.insertPage(-1, document.addPage([0, 0, 612, 792], 0, resources, ''));
        document.findPage(1).put('Contents', page.get('Contents'));
      },
    );
    expect(reportOf(file).repairs).toBe(0);
  });
});

describe('the report', () => {
  test('says how many letters in how many fonts, and shows words as they come out', () => {
    const report = reportOf(made('wrong-letter'));
    expect(report).toMatchObject({ fonts: 1, unreadable: 0, isSigned: false });
    expect(report.repairs).toBeGreaterThan(10);
    expect(report.examples.length).toBeGreaterThan(2);
    expect(report.examples.map(({ before }) => before).join(' ')).toContain('ك');
    for (const { before, after } of report.examples) {
      expect(before).not.toBe(after);
      expect(LINES.join(' ')).toContain(after);
    }
  });

  test('shows a pair turned round, as Chrome copies it', () => {
    const { examples } = reportOf(made('usual'));
    expect(examples).toContainEqual({ before: 'لالختبار', after: 'للاختبار', page: 0 });
  });

  // The second is a font of one byte without names, where the usual names were taken for granted.
  test.each(['no-table-nothing', 'office-no-table'])(
    '%s: counts letters that nothing names',
    (name) => {
      const report = reportOf(made(name));
      expect(report).toMatchObject({ repairs: 0, examples: [] });
      expect(report.unreadable).toBeGreaterThan(100);
      expect(report.unreadable).toBe(report.letters);
    },
  );

  test('a sign that the table of such a font leaves out is counted too', () => {
    const document = opened(made('office'));
    const table = document.findPage(0).get('Resources', 'Font', 'F', 'ToUnicode');
    const text = Buffer.from(table.readStream().asUint8Array()).toString('latin1');
    // All letters of lam but those in a pair.
    table.writeStream(text.replace(/^<\w\w> <0644>$/gm, ''));
    const report = reportOf(document.saveToBuffer('').asUint8Array().slice());
    expect(report.unreadable).toBeGreaterThan(5);
    expect(report.unreadable).toBeLessThan(report.letters);
  });

  test('a letter that a label for copying names is not unreadable', () => {
    const file = made('printed-dots');
    expect(reportOf(file)).toMatchObject({ repairs: 0, fonts: 0, unreadable: 0 });
    expect(engine.repairArabic(engine.open(bytesSource(file)))).toEqual({ outcome: 'nothing' });
  });

  test('the same letters count where no label stands around them, or an empty one', () => {
    for (const [label, share] of [
      ['', 1],
      ['/Span <</ActualText <FEFF>>> BDC', 1],
      ['/Span <</ActualText <FEFF0009>>> BDC', 1],
      ['/Span <</ActualText (b)>> BDC', 0],
      ['/Span /Named BDC', 0],
      ['/Span /Missing BDC', 1],
    ] as const) {
      const document = opened(made('printed-dots'));
      const page = document.findPage(0);
      page.get('Resources').put('Properties', { Named: { ActualText: document.newString('ب') } });
      const content = page.get('Contents');
      const text = Buffer.from(content.readStream().asUint8Array()).toString('latin1');
      const signs = text.match(/BDC\n<\w+> Tj <\w+> Tj/g)?.length ?? 0;
      expect(signs).toBeGreaterThan(20);
      content.writeStream(text.replace(/\/Span <<.*?>>> BDC/g, label));
      const { unreadable } = reportOf(document.saveToBuffer('').asUint8Array().slice());
      expect(unreadable, label).toBe(signs * 2 * share);
    }
  });

  test('a label in a form names letters too, and one around the form', () => {
    for (const isAround of [false, true]) {
      const document = opened(made('printed-dots'));
      const page = document.findPage(0);
      const inner = page.get('Contents').readStream().asString();
      const form = document.addStream(
        isAround ? inner.replace(/\/Span <<.*?>>> BDC|EMC/g, '') : inner,
        {
          Type: document.newName('XObject'),
          Subtype: document.newName('Form'),
          BBox: [0, 0, 612, 792],
          Resources: page.get('Resources'),
        },
      );
      page.put('Resources', { XObject: { Fm: form } });
      const draw = isAround ? '/Span <</ActualText (b)>> BDC /Fm Do EMC' : '/Fm Do';
      page.put('Contents', document.addStream(draw, {}));
      expect(reportOf(document.saveToBuffer('').asUint8Array().slice()).unreadable).toBe(0);
    }
  });

  test('a font without a table whose encoding names its letters for every reader has none', () => {
    const document = opened(made('office-no-table'));
    const font = document.findPage(0).get('Resources', 'Font', 'F');
    font.put('Encoding', document.newName('WinAnsiEncoding'));
    expect(reportOf(document.saveToBuffer('').asUint8Array().slice()).unreadable).toBe(0);
  });

  test('says when there is no text, and whether there are pictures', () => {
    expect(reportOf(fixture('scanned').make())).toMatchObject({ letters: 0, hasPictures: true });
    expect(reportOf(fixture('plain').make()).letters).toBeGreaterThan(0);
  });

  test('of a file without Arabic there is nothing to repair', () => {
    for (const name of ['plain', 'structure', 'forms']) {
      const report = reportOf(fixture(name).make());
      expect([report.repairs, report.unreadable], name).toEqual([0, 0]);
    }
  });
});

describe('the copy', () => {
  /** With the page box of A4 as Chrome writes it. MuPDF would write it as 594.95999 and 841.92. */
  const printedOnA4 = () => {
    const document = opened(made('printed'));
    document.findPage(0).put('MediaBox', [0, 0, 594.95996, 841.92]);
    const file = document.saveToBuffer('').asUint8Array().slice();
    const at = Buffer.from(file).indexOf('594.95999');
    expect(at).toBeGreaterThan(0);
    file.set(Buffer.from('594.95996'), at);
    return file;
  };

  // Poppler reads such numbers more exactly than MuPDF, and drew whole lines a pixel off (S40).
  test('keeps every byte of its file, and says behind them what changed', async () => {
    const file = printedOnA4();
    const { bytes } = await repaired(file);
    expect(Buffer.from(bytes.subarray(0, file.length)).equals(Buffer.from(file))).toBe(true);
    expect(textOf(bytes)).toContain(LINES[0]);
  });

  test('keeps the password of its file', async () => {
    const id = engine.open(bytesSource(made('no-table')));
    const forbid = { print: false, copy: false, edit: false };
    const locked = new Uint8Array(
      await engine.protect(id, { password: 'geheim', forbid }).arrayBuffer(),
    );
    const { bytes } = await repaired(locked, 'geheim');
    expect(() => engine.open(bytesSource(bytes))).toThrow('encrypted-needs-password');
    expect(textOf(bytes, 'geheim')).toContain(LINES[0]);
  });

  test('is not signed any more, and says so', async () => {
    const file = signed(made('usual'));
    expect(reportOf(file).isSigned).toBe(true);
    const { bytes, wasSigned } = await repaired(file);
    expect(wasSigned).toBe(true);
    expect(reportOf(bytes).isSigned).toBe(false);
  });

  test('of a packed file is packed too', async () => {
    const document = opened(made('usual'));
    const packed = document.saveToBuffer('compress,objstms').asUint8Array().slice();
    const { bytes } = await repaired(packed);
    expect(new TextDecoder('latin1').decode(bytes)).toContain('/ObjStm');
    expect(textOf(bytes)).toContain(LINES[0]);
  });

  // Saving writes both in another way that means the same. Until S39 such files were refused.
  const picture = { Type: 'XObject', Subtype: 'Image', ColorSpace: 'DeviceGray' };
  test.each([
    [
      'names its one way of packing in a list',
      deflateSync(Buffer.from([90])),
      { Width: 1, Height: 1, BitsPerComponent: 8, Filter: ['FlateDecode'] },
    ],
    [
      'has a picture in black and white that is not packed',
      // Two pixels in a row: the other six bits of each byte are nothing.
      Buffer.from([0x00, 0x00]),
      { Width: 2, Height: 2, BitsPerComponent: 1 },
    ],
  ])('of a file that %s', async (_, data, entries) => {
    const document = opened(made('usual'));
    const stream = document.addRawStream(data, {});
    const named = (value: unknown): PDFObject | number =>
      typeof value === 'string' ? document.newName(value) : (value as number);
    for (const [key, value] of Object.entries({ ...picture, ...entries }))
      stream.put(key, Array.isArray(value) ? value.map(named) : named(value));
    document.findPage(0).put('Extra', stream);
    const file = document.saveToBuffer('').asUint8Array().slice();
    expect(textOf((await repaired(file)).bytes)).toContain(LINES[0]);
  });
});

/** The file with a field that holds a signature. Nothing about it is real. */
function signed(file: Uint8Array): Uint8Array {
  const document = opened(file);
  const name = (text: string) => document.newName(text);
  const field = document.addObject({
    Type: name('Annot'),
    Subtype: name('Widget'),
    FT: name('Sig'),
    T: 'sign',
    F: 4,
    Rect: [400, 40, 560, 90],
    V: { Type: name('Sig'), Filter: name('Example'), ByteRange: [0, 10, 20, 10], Contents: 'x' },
  });
  const look = document.addStream('0.9 g 0 0 160 50 re f 0 G 2 w 10 10 m 150 40 l S', {
    BBox: [0, 0, 160, 50],
  });
  look.put('Type', name('XObject'));
  look.put('Subtype', name('Form'));
  field.put('AP', { N: look });
  document.findPage(0).put('Annots', [field]);
  document
    .getTrailer()
    .get('Root')
    .put('AcroForm', { SigFlags: 3, Fields: [field] });
  return document.saveToBuffer('').asUint8Array().slice();
}

describe('a broken font', () => {
  const inFont = (kind: string, change: (font: PDFObject) => void) => {
    const document = opened(made(kind));
    change(document.findPage(0).get('Resources', 'Font', 'F'));
    return document.saveToBuffer('').asUint8Array().slice();
  };
  const outcomeOf = (file: Uint8Array) =>
    engine.repairArabic(engine.open(bytesSource(file))).outcome;

  test('that no program can open is left alone, and its file is not refused', () => {
    const file = inFont('wrong-letter', (font) => {
      const data = font.get('DescendantFonts', 0, 'FontDescriptor', 'FontFile2');
      const { hmtx, ...tables } = tablesOf(data.readStream().asUint8Array().slice());
      expect(hmtx).toBeDefined();
      data.writeStream(sfnt(tables));
    });
    expect(outcomeOf(file)).toBe('nothing');
    expect(reportOf(file)).toMatchObject({ repairs: 0, fonts: 0 });
  });

  test('whose table can be read in two ways is left alone too', () => {
    const file = inFont('usual', (font) => {
      const table = font.get('ToUnicode');
      const text = Buffer.from(table.readStream().asUint8Array()).toString('latin1');
      // Without a closing bracket, what follows belongs to the letters or does not.
      table.writeStream(text.replace(/(> <\w{4})>/, '$1'));
    });
    expect(outcomeOf(file)).toBe('nothing');
    expect(reportOf(file)).toMatchObject({ repairs: 0, fonts: 0 });
  });
});
