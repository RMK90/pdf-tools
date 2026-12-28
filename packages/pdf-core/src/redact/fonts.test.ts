import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { bytesSource, createMupdfEngine } from '../node.ts';
import { shorterMap } from './fonts.ts';

const cut = (map: string, codes: readonly number[], bytes: 1 | 2 = 2) =>
  [...shorterMap(Buffer.from(map), new Set(codes), bytes).matchAll(/^<(\w+)> <(\w+)>$/gm)].map(
    ([, code, letter]) => `${code ?? ''}=${letter ?? ''}`,
  );

test('keeps the letters that are still shown, however the table lists them', () => {
  expect(cut('2 beginbfchar <0001> <0041> <0002> <00420043> endbfchar', [2])).toEqual([
    '0002=00420043',
  ]);
  expect(cut('1 beginbfrange <0010> <0020> <0061> endbfrange', [0x12, 0x30])).toEqual([
    '0012=0063',
  ]);
  const list = '2 beginbfrange <01> <02> [<0041> <0042>] <03> <04> <0043> endbfrange';
  expect(cut(list, [2, 4], 1)).toEqual(['02=0042', '04=0044']);
});

test('a longer table is written in parts of a hundred', () => {
  const map = '1 beginbfrange <0000> <00FF> <0400> endbfrange';
  const codes = Array.from({ length: 150 }, (_, at) => at);
  const written = shorterMap(Buffer.from(map), new Set(codes), 2);
  expect(written.match(/\d+ beginbfchar/g)).toEqual(['100 beginbfchar', '50 beginbfchar']);
});

/** Two fonts of a file can share the font inside them, and with it the list of widths. */
function sharedPdf(isApart: boolean): Uint8Array {
  const document = new mupdf.PDFDocument();
  const face = new mupdf.Font('Helvetica');
  const one = document.addFont(face);
  const other = document.newDictionary();
  for (const key of ['Type', 'Subtype', 'BaseFont', 'Encoding', 'DescendantFonts', 'ToUnicode'])
    other.put(key, one.get(key));
  const fonts = document.addObject({ Font: { F1: one, F2: document.addObject(other) } });
  const shown = (text: string) =>
    `<${Array.from(text, (letter) =>
      face
        .encodeCharacter(letter.codePointAt(0) ?? 0)
        .toString(16)
        .padStart(4, '0'),
    ).join('')}>`;
  const first = `BT /F1 20 Tf 50 700 Td ${shown('secret words')} Tj ET`;
  const second = `BT /F2 20 Tf 50 600 Td ${shown('jumping quickly')} Tj ET`;
  for (const content of isApart ? [first, second] : [`${first} ${second}`])
    document.insertPage(-1, document.addPage([0, 0, 600, 800], 0, fonts, content));
  return document.saveToBuffer('').asUint8Array().slice();
}

const placesIn = (bytes: Uint8Array) => {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  return Array.from({ length: document.countPages() }, (_, at) => {
    const places: string[] = [];
    document
      .loadPage(at)
      .toStructuredText('')
      .walk({
        onChar: (letter, [x, y]) => places.push(`${letter} ${x.toFixed(1)} ${y.toFixed(1)}`),
      });
    return places;
  }).flat();
};

test.each([
  ['on the same page', false],
  ['on a page without a box', true],
])('a font that shares its widths with another keeps its places %s', async (_, isApart) => {
  const bytes = sharedPdf(isApart);
  const engine = createMupdfEngine();
  const box = { x: 0.08, y: 0.1, width: 0.1, height: 0.04 };
  const result = engine.redact(engine.open(bytesSource(bytes)), [{ page: 0, box }], {
    colour: 'black',
  });
  if (result.outcome !== 'done') throw new Error(result.reason);
  const after = placesIn(new Uint8Array(await result.file.arrayBuffer()));
  expect(after.length).toBeGreaterThan(15);
  expect(after.filter((place) => !placesIn(bytes).includes(place))).toEqual([]);
});
