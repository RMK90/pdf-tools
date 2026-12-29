import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import { sharedWidthsPdf } from '../../../../fixtures/redact.ts';
import { bytesSource, createMupdfEngine } from '../node.ts';
import { wordsOf } from '../text/words.ts';
import { lookAsBefore, usesIn } from './others.ts';

const opened = (bytes: Uint8Array) => {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (document === null) throw new Error('No PDF');
  return document;
};
/** The file with something changed in it, saved as "redact" saves. */
function after(bytes: Uint8Array, change: (document: mupdf.PDFDocument) => void) {
  const document = opened(bytes);
  change(document);
  return opened(document.saveToBuffer('garbage,compress').asUint8Array().slice());
}
const wordsIn = (document: mupdf.PDFDocument) =>
  wordsOf(document, () => undefined).map((words) => words.map(({ key }) => key));

/** One form with a point, on both pages, and a line of text on each. */
function sharedForm(): Uint8Array {
  const pdf = new PdfBuilder();
  const form = pdf.add(
    '/Type /XObject /Subtype /Form /BBox [0 0 100 100]',
    Buffer.from('10 10 2 2 re f'),
  );
  for (const words of ['one', 'two'])
    pdf.addPage({
      images: `/Fm ${form}`,
      content: `/Fm Do BT /F 20 Tf 60 700 Td (${words}) Tj ET`,
    });
  return pdf.build();
}
const formOn = (document: mupdf.PDFDocument, page: number) =>
  document.findPage(page).get('Resources', 'XObject', 'Fm');

test('letters in other places are seen, although the words are the same', () => {
  // As it was in S37: the list of widths, cut for the font of the first page alone.
  const bytes = sharedWidthsPdf(true);
  const damaged = after(bytes, (document) => {
    const font = document.findPage(0).get('Resources', 'Font', 'F1');
    font.get('DescendantFonts', 0).put('W', []);
  });
  expect(wordsIn(damaged)).toEqual(wordsIn(opened(bytes)));
  expect(lookAsBefore(mupdf, opened(bytes), damaged, [1])).toBe(false);
});

test('a point as small as a full stop that is gone from a shared part is seen', () => {
  const bytes = sharedForm();
  const damaged = after(bytes, (document) => {
    formOn(document, 0).writeStream(' ');
  });
  expect(wordsIn(damaged)).toEqual(wordsIn(opened(bytes)));
  expect(lookAsBefore(mupdf, opened(bytes), damaged, [1])).toBe(false);
});

test('a page that uses the same as before is not drawn, and one with another part is', () => {
  const bytes = sharedForm();
  const same = after(bytes, () => undefined);
  expect([0, 1].map(usesIn(opened(bytes), same))).toEqual([true, true]);
  const changed = after(bytes, (document) => {
    const page = document.findPage(1);
    page.put('Contents', document.addStream('/Fm Do', {}));
  });
  expect([0, 1].map(usesIn(opened(bytes), changed))).toEqual([true, false]);
});

test('a page with another list that it does not draw looks as before', () => {
  const bytes = sharedForm();
  const copy = after(bytes, (document) => {
    document.findPage(0).get('Resources').put('Shading', document.newDictionary());
  });
  expect(usesIn(opened(bytes), copy)(0)).toBe(false);
  expect(lookAsBefore(mupdf, opened(bytes), copy, [0, 1])).toBe(true);
});

/** How a press shows grey, as a colour profile: a curve that makes it much darker. */
function greyProfile(): Uint8Array {
  const tags = { wtpt: 'XYZ ', kTRC: 'curv' };
  const profile = Buffer.alloc(188);
  const write = (at: number, value: string | number) =>
    typeof value === 'string'
      ? profile.write(value, at, 'latin1')
      : profile.writeUInt32BE(value, at);
  const white = [0xf6d6, 0x10000, 0xd32d];
  for (const [at, value] of [
    [0, 190],
    [8, 0x2100000],
    [12, 'prtrGRAYXYZ '],
    [36, 'acsp'],
  ] as const)
    write(at, value);
  for (const [at, part] of white.entries())
    for (const start of [68, 164]) write(start + at * 4, part);
  write(128, 2);
  for (const [at, [name, kind]] of Object.entries(tags).entries()) {
    const [start, length] = at === 0 ? [156, 20] : [176, 14];
    write(132 + at * 12, name);
    write(136 + at * 12, start);
    write(140 + at * 12, length);
    write(start, kind);
  }
  // One number for the whole curve: grey to the power of three.
  write(184, 1);
  return Buffer.concat([profile, Buffer.from([3, 0])]);
}

test('the colour profile of the whole file goes, and that alone is no change of a page', () => {
  const pdf = new PdfBuilder();
  const profile = pdf.add('/N 1', greyProfile());
  pdf.catalogue.push(
    `/OutputIntents [<< /Type /OutputIntent /S /GTS_PDFX /DestOutputProfile ${profile} >>]`,
  );
  // No page draws it. It goes from the lists, and so the second page is drawn for the check.
  const idle = pdf.add(
    '/Type /XObject /Subtype /Form /BBox [0 0 9 9]',
    Buffer.from('0 0 9 9 re f'),
  );
  for (const words of ['one', 'two'])
    pdf.addPage({
      images: `/Idle ${idle}`,
      content: `0.5 g 50 50 200 200 re f BT /F 20 Tf 60 700 Td (${words}) Tj ET`,
    });
  const engine = createMupdfEngine();
  const box = { x: 0.08, y: 0.13, width: 0.2, height: 0.05 };
  const { outcome } = engine.redact(engine.open(bytesSource(pdf.build())), [{ page: 0, box }], {
    colour: 'black',
  });
  expect(outcome).toBe('done');
});

test('a part that holds itself does not go round for ever, and does not hide a change', () => {
  const holding = (content: string) =>
    after(sharedForm(), (document) => {
      const form = formOn(document, 0);
      const own = document.addObject({ XObject: { Fm: form } });
      form.put('Resources', own);
      form.writeStream(content);
    });
  const [one, other] = [holding('10 10 1 1 re f'), holding('10 10 2 2 re f')];
  expect([0, 1].map(usesIn(one, holding('10 10 1 1 re f')))).toEqual([true, true]);
  expect([0, 1].map(usesIn(one, other))).toEqual([false, false]);
});
