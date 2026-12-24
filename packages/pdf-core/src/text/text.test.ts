import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { writtenLines } from '../../../../fixtures/written-text.ts';
import { FontSheet } from './font-sheet.ts';
import { loadFonts, type TextFonts } from './fonts.ts';
import { shapeText, type TextStyle } from './shape.ts';
import { fontFiles } from './font-files.ts';

const fonts: TextFonts = loadFonts(() => ({
  arabic: readFileSync(fontFiles.arabic),
  latin: readFileSync(fontFiles.latin),
}));
const style = { size: 20, direction: 'rtl', align: 'start' } as const;
const shape = (text: string, change: Partial<TextStyle> = {}) =>
  shapeText(fonts, text, { ...style, ...change });

/** The page a stamp makes, as other programs get it. */
function pageOf(text: string, change: Partial<TextStyle> = {}): mupdf.PDFPage {
  const shaped = shape(text, change);
  const pdf = new mupdf.PDFDocument();
  const sheet = new FontSheet(pdf, fonts);
  const content = sheet.draw(shaped, 20);
  const resources = pdf.newDictionary();
  resources.put('Font', sheet.dictionary());
  pdf.insertPage(-1, pdf.addPage([0, 0, shaped.width, shaped.height], 0, resources, content));
  sheet.finish();
  const bytes = pdf.saveToBuffer('compress').asUint8Array().slice();
  const saved = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (saved === null) throw new Error('Not a PDF');
  return saved.loadPage(0) as mupdf.PDFPage;
}

describe('shaping', () => {
  test('joins letters: the glyph of a letter depends on its neighbours', () => {
    const glyphs = (text: string) => shape(text).glyphs.map(({ glyph }) => glyph);
    const [alone] = glyphs('ع');
    const [first, middle, last] = glyphs('ععع');
    expect(new Set([alone, first, middle, last]).size).toBe(4);
  });

  test('writes Arabic from right to left, and numbers and Latin in it from left to right', () => {
    const at = (text: string, wanted: string) =>
      shape(text).glyphs.find((glyph) => glyph.text === wanted)?.x ?? NaN;
    const line = 'صفحة 12 من PDF';
    expect(at(line, 'ص')).toBeGreaterThan(at(line, '1'));
    expect(at(line, '1')).toBeLessThan(at(line, '2'));
    expect(at(line, '1')).toBeGreaterThan(at(line, 'P'));
    expect(at(line, 'P')).toBeLessThan(at(line, 'F'));
  });

  test('turns brackets the way they are read', () => {
    const { glyphs } = shape('أ (ب) ج');
    const [open] = shape('(', { direction: 'ltr' }).glyphs;
    const [left] = glyphs.filter(({ text }) => '()'.includes(text)).sort((a, b) => a.x - b.x);
    // The bracket on the left looks like "(" and reads as the closing one.
    expect(left).toMatchObject({ glyph: open?.glyph, text: ')' });
  });

  test('keeps both brackets with the Latin text they belong to', () => {
    const { glyphs } = shape('باستخدام Chrome (12)');
    const at = (text: string) => glyphs.findIndex((glyph) => glyph.text === text);
    expect(at('(')).toBeLessThan(at('1'));
    expect(at(')')).toBeGreaterThan(at('2'));
    // The marks that say so are not written.
    expect(glyphs.map(({ text }) => text).join('')).not.toMatch(/[\u200e\u200f]/);
  });

  test('uses one font for Arabic and one for the rest', () => {
    const { glyphs } = shape('ب a 1 ١ ş پ');
    const fontOf = (text: string) => glyphs.find((glyph) => glyph.text === text)?.font;
    expect(['ب', '١', 'پ'].map(fontOf)).toEqual(['arabic', 'arabic', 'arabic']);
    expect(['a', '1', 'ş'].map(fontOf)).toEqual(['latin', 'latin', 'latin']);
  });

  test('measures: twice the size is twice as wide, and lines add up', () => {
    const one = shape('مرحبا hello');
    expect(shape('مرحبا hello', { size: 40 }).width).toBeCloseTo(one.width * 2, 1);
    expect(one.width).toBeGreaterThan(60);
    expect(shape('مرحبا\nhello').height).toBeCloseTo(one.height * 2, 5);
    expect(shape('').width).toBe(0);
  });

  test.each([
    ['ltr', 'start', 'left'],
    ['ltr', 'end', 'right'],
    ['rtl', 'start', 'right'],
    ['rtl', 'end', 'left'],
  ] as const)('in %s, aligned to the %s is to the %s', (direction, align, side) => {
    const { glyphs, width } = shape('a\nwide wide wide', { direction, align });
    const x = glyphs[0]?.x ?? NaN;
    expect(side === 'left' ? x : width - x).toBeLessThan(15);
  });

  test.each(['日本語', 'ไทย', '😀', 'a\u0007b'])(
    'says so when it has no letters for %s',
    (text) => {
      expect(() => shape(text)).toThrow('unsupported-text');
    },
  );

  test('takes markup as text', () => {
    const { glyphs } = shape('<b>&amp;&lt; & a&b', { direction: 'ltr' });
    expect(glyphs.map(({ text }) => text).join('')).toBe('<b>&amp;&lt; & a&b');
  });
});

describe('several paragraphs', () => {
  test('each runs in the direction of its first letter', () => {
    const { glyphs, width } = shape('Name\nالاسم\n12', { direction: 'auto' });
    const xOf = (text: string) => glyphs.find((glyph) => glyph.text === text)?.x ?? NaN;
    expect(xOf('N')).toBeCloseTo(0, 1);
    expect(width - xOf('ا')).toBeLessThan(10);
    // Without a letter, from left to right, as browsers do.
    expect(xOf('1')).toBeCloseTo(0, 1);
  });

  test('break where the room ends, and keep the direction of the paragraph', () => {
    const text = 'الشارع الأول PDF tools بناية 12';
    const maxWidth = 100;
    const { lines, width, height, glyphs } = shape(text, { direction: 'auto', maxWidth });
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(' ')).toBe(text);
    expect(width).toBeLessThanOrEqual(maxWidth + 0.5);
    expect(height).toBeCloseTo(lines.length * 32, 5);
    for (const at of lines.keys()) {
      const right = Math.max(...glyphs.filter(({ line }) => line === at).map(({ x }) => x));
      expect(width - right).toBeLessThan(20);
    }
  });

  test('a word with no room is broken, so that nothing leaves the page', () => {
    const { lines, width } = shape('a verylongaddresswithoutanyspace', { maxWidth: 80 });
    expect(width).toBeLessThanOrEqual(80.5);
    expect(lines.join('').replaceAll(' ', '')).toBe('averylongaddresswithoutanyspace');
  });

  test('stay whole while there is room', () => {
    expect(shape('one two\n\nthree', { maxWidth: 500 }).lines).toEqual(['one two', '', 'three']);
  });
});

describe('writing', () => {
  test.each([
    'رقم ١٢٣٤ هنا',
    '٢٤/١٢/٢٠٢٦',
    'افتح ملف PDF باستخدام Chrome الآن',
    'Name: محمد علي (Doha)',
    'كَتَبَ لا إله',
    'هاتف: +974 5555 1234',
    'السعر 12.50 ريال (تقريبا)',
    'first line\nالسطر الثاني\nthird',
  ])('letters are in the file in the order they were typed: %s', (text) => {
    expect(writtenLines(pageOf(text, { direction: 'auto' })).join('\n')).toBe(text);
  });

  test('lines with Arabic say what they read as, for readers that take their word for it', () => {
    const contentOf = (text: string) =>
      new FontSheet(new mupdf.PDFDocument(), fonts).draw(shape(text), 20);
    const [, code = ''] = /ActualText <([0-9a-f]+)>/.exec(contentOf('لا PDF')) ?? [];
    expect(Buffer.from(code, 'hex').swap16().toString('utf16le')).toBe('\ufeffلا PDF');
    expect(contentOf('PDF')).not.toContain('ActualText');
  });

  test('looks exactly as the engine draws the same text itself', () => {
    const text = 'كَتَبَ لا إلى PDF ١٢';
    const page = pageOf(text);
    const grey = (from: mupdf.Page) => {
      const pixmap = from.toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceGray, false);
      return { ink: pixmap.getPixels().map((value) => 255 - value), width: pixmap.getWidth() };
    };
    const shaped = shape(text);
    const html = `<html><style>@page{margin:0}body{margin:0;font:20px latin;white-space:pre}p{margin:0;line-height:${String(shaped.height)}px}</style><p dir="rtl">${text}</p></html>`;
    const own = mupdf.Document.openDocument(new TextEncoder().encode(html), 'text/html');
    own.layout(shaped.width, 200, 20);
    const [ours, theirs] = [grey(page), grey(own.loadPage(0))];
    const profile = ({ ink, width }: typeof ours) =>
      Array.from({ length: Math.floor(shaped.width * 2) }, (_, x) => {
        let sum = 0;
        for (let at = x; at < ink.length; at += width) sum += ink[at] ?? 0;
        return sum;
      });
    // The ink in every column. The two may differ in height, which a stamp chooses for itself.
    const [a, b] = [profile(ours), profile(theirs)];
    const difference = a.reduce((sum, value, x) => sum + Math.abs(value - (b[x] ?? 0)), 0);
    expect(difference / a.reduce((sum, value) => sum + value, 0)).toBeLessThan(0.03);
  });

  test.each([
    'هذا نص عربي بسيط',
    'لا يمكن إلغاء الطلب الآن',
    'پژوهش گچ',
    'The final offer, Ünïcode şčř Ελλ Привет',
  ])('can be found and copied: %s', (text) => {
    const direction = /^[A-Z]/.test(text) ? 'ltr' : 'rtl';
    const got = pageOf(text, { direction }).toStructuredText('').asText().trim();
    expect(got).toBe(text);
  });

  test('keeps every word of mixed text readable', () => {
    const got = pageOf('افتح ملف PDF باستخدام Chrome').toStructuredText('').asText();
    for (const word of ['افتح', 'ملف', 'PDF', 'باستخدام', 'Chrome']) expect(got).toContain(word);
  });

  test('puts only the letters that are used into the file', () => {
    const pdf = pageOf('مرحبا hello').getObject();
    const sizes: number[] = [];
    pdf.get('Resources', 'Font').forEach((font) => {
      const descriptor = font.get('DescendantFonts', 0, 'FontDescriptor');
      expect(font.get('BaseFont').asName()).toMatch(/^[A-Z]{6}\+/);
      sizes.push(descriptor.get('FontFile2').readRawStream().getLength());
    });
    expect(sizes).toHaveLength(2);
    expect(Math.max(...sizes)).toBeLessThan(12_000);
  });
});
