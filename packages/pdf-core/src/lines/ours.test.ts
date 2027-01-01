import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, it } from 'vitest';
import { lineFonts } from '../../../../scripts/fonts/line-fonts.ts';
import { linePages, linesPdf } from '../../../../fixtures/letters-invoices.ts';
import {
  inFonts,
  namedFontPdf,
  officeFonts,
  officePdf,
  widthOf,
} from '../../../../fixtures/office.ts';
import { fontFiles, lineFontFiles } from '../text/font-files.ts';
import { mapLineFonts } from '../text/line-font-set.ts';
import type { OwnFontFiles } from './own-fonts.ts';
import { PdfLines } from './pdf-lines.ts';

const opened = (bytes: Uint8Array) => new mupdf.PDFDocument(bytes);
const { resolve } = createRequire(import.meta.url);
let files: OwnFontFiles;
beforeAll(() => {
  const font = (name: string, path: string) => ({
    font: new mupdf.Font(name, readFileSync(path)),
    ...{ title: name, stem: 80 },
  });
  files = {
    text: {
      latin: font('NotoSans-Regular', fontFiles.latin),
      latinBold: font('NotoSans-Bold', fontFiles.latinBold),
    },
    lines: mapLineFonts(lineFontFiles, (path) => new Uint8Array(readFileSync(path))),
  };
});

const numberOf = (lines: PdfLines, page: number, text: string) => {
  const found = lines.linesOn(page).lines.find((one) => one.text === text);
  if (found === undefined) throw new Error(`There is no line "${text}"`);
  return found.line;
};
const tried = (bytes: Uint8Array, from: string, text: string, page = 0, own = files) => {
  const lines = new PdfLines(mupdf, opened(bytes), () => own);
  return lines.tryLine({ page, line: numberOf(lines, page, from), text });
};
type Wish = readonly [page: number, from: string, to: string];
/** Changes lines, saves the file and opens it again. */
function changed(bytes: Uint8Array, wishes: readonly Wish[]) {
  const lines = new PdfLines(mupdf, opened(bytes), () => files);
  const changes = wishes.map(([page, from, text]) => {
    const change = { page, line: numberOf(lines, page, from), text };
    const answer = lines.tryLine(change);
    if (answer.outcome !== 'fits' || answer.ours === undefined) throw new Error('Not in ours');
    return { ...change, inOurs: answer.ours.fonts };
  });
  const copy = opened(bytes);
  lines.change(copy, changes);
  const after = opened(copy.saveToBuffer('garbage').asUint8Array().slice());
  const pages = changes.map((change) => ({
    ...{ page: change.page, from: change.page },
    changes: changes.filter(({ page }) => page === change.page),
  }));
  return { after, isAsPromised: lines.isAsPromised(after, pages) };
}
const textOn = (document: mupdf.PDFDocument, page: number) =>
  document.loadPage(page).toStructuredText('').asText();
/** The names of the fonts that the letters of a line stand in, as the engine draws them. */
function fontsOf(document: mupdf.PDFDocument, page: number, text: string): string[] {
  const fonts = new Set<string>();
  const { blocks } = JSON.parse(
    document.loadPage(page).toStructuredText('preserve-spans').asJSON(),
  ) as { blocks: { lines?: { text: string; font: { name: string } }[] }[] };
  for (const { lines = [] } of blocks)
    for (const line of lines) if (text.includes(line.text.trim())) fonts.add(line.font.name);
  return [...fonts].map((name) => name.replace(/^[A-Z]{6}\+/, ''));
}
/** How often a program of a font is in a file, by the name of the font. */
function programsIn(document: mupdf.PDFDocument): string[] {
  const names: string[] = [];
  for (let number = 1; number < document.countObjects(); number++) {
    const one = document.newIndirect(number).resolve();
    if (one.isDictionary() && one.get('Type').toString() === '/FontDescriptor')
      names.push(one.get('FontName').asName());
  }
  return names;
}

describe.each(['word', 'writer'] as const)('a letter that the font lacks, style "%s"', (style) => {
  const file = linesPdf(style);
  const [from, to] = ['Dear Mr and Mrs Harper,', 'Dear Ms Żak,'];

  it('is refused where no font of ours looks like the one of the file', () => {
    // The fonts inside the engine alone: the file is set in Noto Sans.
    expect(tried(file, from, to, 0, {})).toEqual({ outcome: 'missing', letters: ['Ż'] });
  });

  it('puts the whole line into a font of ours, and says and shows it before', () => {
    const answer = tried(file, from, to);
    expect(answer).toMatchObject({ outcome: 'fits', ours: { letters: ['Ż'] } });
    if (answer.outcome !== 'fits' || answer.ours === undefined) throw new Error('Not in ours');
    const { width, height, left, png } = answer.ours.preview;
    expect(png.type).toBe('image/png');
    expect(left).toBeLessThan(0);
    expect(width).toBeGreaterThan(widthOf(to));
    expect(height).toBeGreaterThan(11);
  });

  it('is not written by somebody who was not told', () => {
    const lines = new PdfLines(mupdf, opened(file), () => files);
    const change = { page: 0, line: numberOf(lines, 0, from), text: to };
    expect(() => {
      lines.change(opened(file), [change]);
    }).toThrow();
  });

  it('can be read, and no letter of the line is in the old font', () => {
    const { after, isAsPromised } = changed(file, [[0, from, to]]);
    expect(isAsPromised).toBe(true);
    expect(textOn(after, 0)).toContain(to);
    expect(textOn(after, 0)).not.toContain(from);
    expect(fontsOf(after, 0, to)).toEqual(['NotoSans-Regular']);
  });

  it('names only the letter that ours lacks as well', () => {
    expect(tried(file, from, 'Dear Ms Żak ☎')).toEqual({ outcome: 'missing', letters: ['☎'] });
  });

  it('keeps the font of the file when its letters are enough', () => {
    expect(tried(file, '27 Mill Road', '84 Mill Road')).toEqual({ outcome: 'fits' });
  });

  it('has each font of ours in the file once, with no more than its letters', () => {
    const before = programsIn(opened(file)).length;
    const { after, isAsPromised } = changed(file, [
      [0, from, to],
      [0, 'Helen Ward', 'Zoë Žák'],
      [linePages.invoice, 'Oakfield Dental Practice', 'Oakfield Łódź'],
      [linePages.linked, 'The hall measures 120 m2', 'The Łódź measures 120 m2'],
    ]);
    expect(isAsPromised).toBe(true);
    expect(programsIn(after)).toHaveLength(before + 1);
  });

  it('takes what belongs to the words along, also links and turned pages', () => {
    const { after, isAsPromised } = changed(file, [
      [
        linePages.linked,
        'The opening times are on our website and at the door.',
        'The new ŻŹŁ opening times are on our website and at the door.',
      ],
      [linePages.turned, 'The page is turned in the file', 'The żółty page is turned'],
    ]);
    expect(isAsPromised).toBe(true);
    const [note] = [after.findPage(linePages.linked).get('Annots', 0, 'Rect')];
    const old = opened(file).findPage(linePages.linked).get('Annots', 0, 'Rect');
    const by = note.get(0).asNumber() - old.get(0).asNumber();
    expect(by).toBeCloseTo(widthOf('new ŻŹŁ '), 0);
    expect(textOn(after, linePages.turned)).toContain('The żółty page');
  });
});

it.each([
  ['carlito', 'EvenLineSans-Regular'],
  ['gelasio', 'EvenLineSerif-Regular'],
] as const)('finds the font with the widths of an office for %s', (name, title) => {
  const file = inFonts(officeFonts[name], () => linesPdf('word'));
  const { after, isAsPromised } = changed(file, [[0, '27 Mill Road', '27 Żółw Road']]);
  expect(isAsPromised).toBe(true);
  expect(fontsOf(after, 0, '27 Żółw Road')).toEqual([title]);
});

describe('an engine that starts anew and has more fonts of ours', () => {
  const file = inFonts(officeFonts.carlito, () => linesPdf('word'));
  const [from, to] = ['27 Mill Road', '27 Żółw Road'];
  const shown = () => {
    const answer = tried(file, from, to, 0, files.text === undefined ? {} : { text: files.text });
    if (answer.outcome !== 'fits' || answer.ours === undefined) throw new Error('Not in ours');
    return answer.ours.fonts;
  };
  const again = (own: OwnFontFiles) => {
    const lines = new PdfLines(mupdf, opened(file), () => own);
    const change = { page: 0, line: numberOf(lines, 0, from), text: to, inOurs: shown() };
    return { lines, change };
  };

  it('writes a line in the font that was shown, as large and as wide', () => {
    const { lines, change } = again(files);
    const copy = opened(file);
    lines.change(copy, [change]);
    expect(fontsOf(copy, 0, to)).toEqual(['NotoSans-Regular']);
    // Somebody types on in it.
    expect(lines.tryLine({ ...change, text: `${to}s` })).toMatchObject({
      ours: { fonts: change.inOurs },
    });
    expect(lines.isAsPromised(copy, [{ page: 0, from: 0, changes: [change] }])).toBe(true);
  });

  it('refuses it when that font is not there, and takes no other one', () => {
    const { lines, change } = again(files.lines === undefined ? {} : { lines: files.lines });
    expect(lines.tryLine(change).outcome).toBe('missing');
    expect(() => {
      lines.change(opened(file), [change]);
    }).toThrow();
    expect(lines.drawLines(0, [change], 1)).toEqual([]);
  });
});

it('writes with a font inside the engine where the file names one and does not hold it', () => {
  const file = namedFontPdf('Invoice of March');
  const { after, isAsPromised } = changed(file, [[0, 'Invoice of March', 'Invoice of Март']]);
  expect(isAsPromised).toBe(true);
  expect(fontsOf(after, 0, 'Invoice of Март')).toEqual(['NimbusSans-Regular']);
  expect(new PdfLines(mupdf, after).linesOn(0).lines.map(({ text }) => text)).toEqual([
    'Invoice of Март',
  ]);
});

it('refuses where the two fonts would be told apart', () => {
  // Cairo is a font without serifs as well, with letters of other shapes.
  const words =
    'Dear Mr and Mrs Harper, thank you for your letter of 27 March. We owe you 1,384.50.';
  const cairo = ['400Regular', '700Bold'].map((file) =>
    resolve(`@expo-google-fonts/cairo/${file}/Cairo_${file}.ttf`),
  ) as [string, string];
  const file = inFonts(cairo, () =>
    officePdf([{ runs: [{ text: words, x: 70, y: 700 }] }], 'writer'),
  );
  expect(tried(file, words, 'Dear Ms Żak').outcome).toBe('missing');
});

it('the fonts in the repository are what the script makes', () => {
  for (const { path, make } of lineFonts)
    expect(make().equals(readFileSync(path)), path).toBe(true);
});
