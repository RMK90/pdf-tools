import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { describe, expect, it } from 'vitest';
import { fontFiles } from '../../../packages/pdf-core/src/text/font-files.ts';
import { hasDrawing, readProgram } from './program.ts';

const file = new Uint8Array(readFileSync(fontFiles.latin));
const drawn = (program: ReturnType<typeof readProgram>) =>
  new Set(program?.signs.flatMap(({ letters, isDrawn }) => (isDrawn ? [...letters] : [])));

/** The font with nothing but the drawings of these letters, as a program that writes PDFs leaves it. */
function cutDown(letters: string): Uint8Array {
  const document = new mupdf.PDFDocument();
  const font = new mupdf.Font('latin', file);
  const fonts = document.newDictionary();
  const own = document.addFont(font);
  fonts.put('F', own);
  const resources = document.newDictionary();
  resources.put('Font', fonts);
  const codes = Array.from(letters, (letter) =>
    font.encodeCharacter(letter).toString(16).padStart(4, '0'),
  );
  const content = `BT /F 9 Tf <${codes.join('')}> Tj ET`;
  document.insertPage(-1, document.addPage([0, 0, 99, 99], 0, resources, content));
  document.subsetFonts();
  return document
    .findPage(0)
    .get('Resources', 'Font', 'F', 'DescendantFonts', 0)
    .get('FontDescriptor', 'FontFile2')
    .readStream()
    .asUint8Array()
    .slice();
}

describe('the letters that a TrueType font can draw', () => {
  it('finds all of them in a whole font, also those made of parts', () => {
    const letters = drawn(readProgram(file));
    for (const letter of 'AZazÄéßñçœ') expect(letters).toContain(letter);
    expect(letters).not.toContain(' ');
  });
  it('counts only drawings, not the list of the font, once it was cut down', () => {
    const program = readProgram(cutDown('Haus'));
    // The first sign is the box for what is missing.
    const count = program?.signs.filter(({ id, isDrawn }) => isDrawn && id > 0).length;
    expect(count).toBe(4);
  });
});

/** A list of the format CFF: how many, where each ends, and the pieces. */
const list = (pieces: readonly (readonly number[])[]): number[] => {
  if (pieces.length === 0) return [0, 0];
  let end = 1;
  const ends = pieces.map(({ length }) => (end += length));
  return [0, pieces.length, 1, 1, ...ends, ...pieces.flat()];
};
const bytes = (text: string) => Array.from(text, (sign) => sign.charCodeAt(0));
/** A number in five bytes, so that the length does not depend on it. */
const long = (value: number) => [29, 0, 0, value >> 8, value & 255];

/** A CFF font with three signs: ".notdef", "a", which is drawn, and "b", which is only named. */
function smallCff(): Uint8Array {
  const [start, names, strings, shared] = [
    [1, 0, 4, 1],
    list([bytes('Small')]),
    list([]),
    list([]),
  ];
  const top = (charset: number, signs: number) => [...long(charset), 15, ...long(signs), 17];
  const before =
    start.length + names.length + list([top(0, 0)]).length + strings.length + shared.length;
  const charset = [0, 0, 66, 0, 67];
  const signs = list([[14], [139, 139, 21, 150, 150, 5, 14], [139, 14]]);
  return Uint8Array.from([
    ...start,
    ...names,
    ...list([top(before, before + charset.length)]),
    ...strings,
    ...shared,
    ...charset,
    ...signs,
  ]);
}

describe('the letters that a CFF font can draw', () => {
  it('leaves out a sign that is named and empty', () => {
    const program = readProgram(smallCff());
    expect(program?.signs.map(({ name, isDrawn }) => [name, isDrawn])).toEqual([
      ['.notdef', false],
      ['a', true],
      ['b', false],
    ]);
    expect(drawn(program)).toEqual(new Set(['a']));
  });
  it('tells a drawing from a width and an end', () => {
    expect(hasDrawing([139, 14], 2)).toBe(false);
    expect(hasDrawing([28, 1, 200, 139, 1, 14], 2)).toBe(false);
    expect(hasDrawing([139, 139, 21, 150, 150, 5, 14], 2)).toBe(true);
    // An accent and a letter put together by the end itself.
    expect(hasDrawing([139, 139, 200, 201, 14], 2)).toBe(true);
    expect(hasDrawing([139, 239, 13, 14], 1)).toBe(false);
  });
});

/** Hides bytes as a Type 1 font does. */
function hidden(plain: readonly number[], key: number): number[] {
  let state = key;
  return plain.map((byte) => {
    const own = byte ^ (state >> 8);
    state = ((own + state) * 52845 + 22719) & 0xffff;
    return own;
  });
}

describe('the letters that a Type 1 font can draw', () => {
  it('reads the names, the numbers and the drawings', () => {
    const sign = (name: string, code: readonly number[]) => {
      const own = hidden([0, 0, 0, 0, ...code], 4330);
      return [...bytes(`/${name} ${String(own.length)} RD `), ...own, ...bytes(' ND\n')];
    };
    const inside = [
      ...bytes(
        'dup /Private 8 dict dup begin /lenIV 4 def 2 index /CharStrings 2 dict dup begin\n',
      ),
      ...sign('eacute', [139, 239, 13, 139, 21, 150, 150, 5, 9, 14]),
      ...sign('space', [139, 239, 13, 14]),
      ...bytes('end end'),
    ];
    const plain =
      '%!PS-AdobeFont-1.0\n/Encoding 256 array\ndup 5 /eacute put\nreadonly def\ncurrentfile eexec\n';
    const program = readProgram(
      Uint8Array.from([...bytes(plain), ...hidden([1, 2, 3, 4, ...inside], 55665)]),
    );
    expect(program?.kind).toBe('type1');
    expect(program?.namesByCode.get(5)).toBe('eacute');
    expect(drawn(program)).toEqual(new Set(['é']));
    expect(program?.signs).toHaveLength(2);
  });
});

it('reads nothing from what is no font', () => {
  expect(readProgram(Uint8Array.from(bytes('no font at all')))).toBeUndefined();
});
