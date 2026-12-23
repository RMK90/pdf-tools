import { strToU8, zipSync } from 'fflate';
import { expect, test } from 'vitest';
import { arabicLines, generateArabicPdf } from '../../fixtures/arabic.ts';
import { collect } from '../../fixtures/pdf.ts';
import { documents, truthOf } from './documents.ts';
import { drawDocument } from './draw.ts';
import { measureText } from './measure.ts';
import { readDocx, readResult } from './read.ts';

const run = (text: string) => `<w:r><w:t xml:space="preserve">${text}</w:t></w:r>`;
const paragraph = (...runs: string[]) => `<w:p>${runs.join('')}</w:p>`;
const docx = (body: string, others: Record<string, string> = {}) =>
  zipSync({
    'word/document.xml': strToU8(
      `<?xml version="1.0"?><w:document><w:body>${body}</w:body></w:document>`,
    ),
    ...Object.fromEntries(Object.entries(others).map(([name, xml]) => [name, strToU8(xml)])),
  });

test('reads the paragraphs of a Word file, with tabs, line breaks and signs', () => {
  const body =
    paragraph(run('سطر '), run('أول &amp; ثانٍ &#x661;')) +
    paragraph('<w:r><w:t>a</w:t><w:tab/><w:t>b</w:t><w:br/><w:t>c</w:t></w:r>');
  expect(readDocx(docx(body))[0]).toBe('سطر أول & ثانٍ ١\na\tb\nc');
});

test('leaves out deleted text and the second copy of a text box', () => {
  const box = (text: string) => `<w:txbxContent>${paragraph(run(text))}</w:txbxContent>`;
  const body =
    paragraph('<w:del><w:r><w:delText>gone</w:delText></w:r></w:del>', run('kept')) +
    paragraph(
      `<mc:AlternateContent><mc:Choice>${box('in a box')}</mc:Choice><mc:Fallback>${box('in a box')}</mc:Fallback></mc:AlternateContent>`,
    );
  expect(readDocx(docx(body))[0]?.split(/\n+/).filter(Boolean)).toEqual(['kept', 'in a box']);
});

test('reads the cells of a table in both directions, since its file may not say which is right', () => {
  const cell = (text: string) => `<w:tc>${paragraph(run(text))}</w:tc>`;
  const table = (properties: string) =>
    `<w:tbl><w:tblPr>${properties}</w:tblPr><w:tr>${cell('1')}${cell('2')}</w:tr></w:tbl>`;
  const words = (text: string) => text.split(/\s+/).filter(Boolean).join(' ');
  expect(readDocx(docx(table(''))).map(words)).toEqual(['1 2', '2 1']);
  expect(readDocx(docx(table('<w:bidiVisual/>'))).map(words)).toEqual(['1 2']);
});

test('reads headers and footers, where some sites put the first and last line', () => {
  const part = (text: string) => `<w:hdr>${paragraph(run(text))}</w:hdr>`;
  const file = docx(paragraph(run('middle')), {
    'word/header1.xml': part('top'),
    'word/footer1.xml': part('bottom'),
  });
  expect(readDocx(file)[0]?.split(/\n+/).filter(Boolean)).toEqual(['top', 'middle', 'bottom']);
});

test.each(documents.filter(({ scan }) => scan === undefined))(
  'reads the text of $id back from its PDF as correct, so mistakes are those of a site',
  (document) => {
    const result = measureText(truthOf(document), readResult('x.pdf', drawDocument(document)));
    expect(result).toMatchObject({ score: 3, digits: 1 });
  },
);

/** Written by hand, with one glyph for lam-alef, as most programs do. MuPDF alone has 33% errors. */
test('reads Arabic as other programs write it', () => {
  for (const mapping of ['letters', 'presentation'] as const) {
    const pdf = collect(generateArabicPdf(arabicLines, mapping));
    const truth = arabicLines.map(({ source }) => source).join('\n');
    expect(measureText(truth, readResult('x.pdf', pdf))).toMatchObject({ score: 3, digits: 1 });
  }
});

test('reads plain text in the encodings of Windows', () => {
  expect(readResult('a.txt', strToU8('\uFEFFمرحبا'))).toEqual(['مرحبا']);
  expect(readResult('a.txt', new Uint8Array([0xff, 0xfe, 0x45, 0x06]))).toEqual(['م']);
  expect(readResult('a.txt', new Uint8Array([0xe3, 0xd1]))).toEqual(['مر']);
});

test('says what it cannot read', () => {
  expect(() => readResult('a.docx', strToU8('not a zip'))).toThrow('cannot be opened');
  expect(() => readResult('a.pdf', strToU8('nothing'))).toThrow('cannot be opened');
  expect(() => readResult('a.doc', strToU8('x'))).toThrow('.doc');
});
