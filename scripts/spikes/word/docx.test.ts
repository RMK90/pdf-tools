import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { expect, test } from 'vitest';
import { textOfBlock, type Section } from './blocks.ts';
import { arabic, english } from './content.ts';
import { readDocx } from './docx-read.ts';
import { writeDocx } from './docx-write.ts';

const bodyOf = (sections: readonly Section[]) =>
  strFromU8(unzipSync(writeDocx(sections))['word/document.xml'] ?? new Uint8Array());
const says = (text: string, isRtl: boolean): Section[] => [
  { columns: 1, blocks: [{ kind: 'paragraph', isRtl, runs: [{ text }] }] },
];

test.each([
  ['arabic', arabic],
  ['english', english],
])('reads back what it wrote: %s', (_, sections) => {
  const wanted = sections.flatMap(({ blocks }) => blocks);
  const read = readDocx(writeDocx(sections));
  expect(read.map(textOfBlock)).toEqual(wanted.map(textOfBlock));
  expect(read.map(({ kind }) => kind)).toEqual(wanted.map(({ kind }) => kind));
  expect(read.map(({ isRtl }) => isRtl)).toEqual(wanted.map(({ isRtl }) => isRtl));
});

test('marks an Arabic paragraph and its runs, and leaves the Latin word unmarked', () => {
  const body = bodyOf(says('افتح ملف PDF الآن', true));
  expect(body).toContain('<w:bidi/>');
  const runs = [...body.matchAll(/<w:r>(.*?)<\/w:r>/g)].map(([run]) => run);
  expect(runs.map((run) => run.includes('<w:rtl/>'))).toEqual([true, false, true]);
  expect(runs[1]).toContain('>PDF<');
});

test('keeps a number in the Arabic run beside it, as Word does', () => {
  const body = bodyOf(says('في عام 2025 نحو 12.5% منها', true));
  expect(body.match(/<w:r>/g)).toHaveLength(1);
});

test('marks nothing in an English paragraph but its Arabic word', () => {
  const body = bodyOf(says('The word مرحبا means hello', false));
  expect(body).not.toContain('<w:bidi/>');
  expect(body.match(/<w:rtl\/>/g)).toHaveLength(1);
});

test('turns the columns of an Arabic table and of an Arabic section round', () => {
  const body = bodyOf(arabic);
  expect(body).toContain('<w:bidiVisual/>');
  expect(body).toMatch(/<w:sectPr>(?:(?!<\/w:sectPr>).)*w:num="2"(?:(?!<\/w:sectPr>).)*<w:bidi\/>/);
  expect(bodyOf(english)).not.toContain('<w:bidiVisual/>');
});

test('escapes text and drops letters that XML does not allow', () => {
  const read = readDocx(writeDocx(says('a < b & "c"\u0001', false)));
  expect(read.map(textOfBlock)).toEqual(['a < b & "c"']);
});

test('reads a text box once, though Word files hold it twice', () => {
  const box = '<w:p><w:r><w:t>in a box</w:t></w:r></w:p>';
  const xml = `<w:document><w:body><w:p><w:r><mc:AlternateContent><mc:Choice><w:txbxContent>${box}</w:txbxContent></mc:Choice><mc:Fallback><w:txbxContent>${box}</w:txbxContent></mc:Fallback></mc:AlternateContent></w:r></w:p></w:body></w:document>`;
  const read = readDocx(zipSync({ 'word/document.xml': strToU8(xml) }));
  expect(read.map(textOfBlock)).toEqual(['in a box']);
});
