import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { bytesOf, itemsOf } from '../../../packages/pdf-core/src/redact/walk.ts';
import { fontFiles } from '../../../packages/pdf-core/src/text/font-files.ts';
import { bytesOfFile, listed, own } from './files.ts';
import type { PageFont } from './font.ts';
import { learnShapes } from './learn.ts';
import { eachLetter, walkText, type Fonts } from './walk.ts';

/**
 * Checks "holds the whole alphabet" by eye: draws every letter that count.ts says a font holds, with the
 * font itself and the engine, beside the letter that is meant. An empty place or another letter is a fault
 * of the rule. Writes spike-files/s44-c/sheet-<name>.png.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/spikes/edit-text/sheet.ts <part of a name> <page, from 1> [font, from 1]
 */
const [name = '', page = '1', nth = '1'] = process.argv.slice(2);
const one = listed().find((file) => file.name.includes(name));
if (one === undefined) throw new Error('There is no such file');
const document = new mupdf.PDFDocument(bytesOfFile(one));
const fonts: Fonts = new Map();
const counts = new Map<PageFont, number>();
walkText(document.findPage(Number(page) - 1), {
  fonts,
  onShow(show) {
    eachLetter(show, () => counts.set(show.font, (counts.get(show.font) ?? 0) + 1));
  },
});
const font = [...counts].sort(([, a], [, b]) => b - a)[Number(nth) - 1]?.[0];
if (font?.program === undefined) throw new Error('There is no such font in the file');
const described = itemsOf(font.object.get('DescendantFonts'))[0] ?? font.object;
const file = ['FontFile', 'FontFile2', 'FontFile3']
  .map((key) => described.get('FontDescriptor', key))
  .find((stream) => stream.isStream());
if (file === undefined) throw new Error('The font has no program');
const drawn = new mupdf.Font(font.name, bytesOf(file));
const label = new mupdf.Font('Helvetica');
const arabic = new mupdf.Font('arabic', readFileSync(fontFiles.arabic));

const signs = font.program.signs
  .filter(({ isDrawn, letters }) => isDrawn && letters.size > 0)
  .map(({ id, letters }) => ({ id, letter: [...letters][0] ?? '' }))
  .filter(({ letter }) => /\p{L}|\p{N}/u.test(letter))
  .sort((a, b) => a.letter.localeCompare(b.letter));
// Arabic shapes are known from the pages. "i", "m" and "f": at the start, in the middle, at the end.
const pages = Array.from({ length: Math.min(document.countPages(), 60) }, (_, at) => at);
for (const [letter, code] of [...(learnShapes(document, fonts, pages).get(font) ?? [])].sort())
  signs.push({ id: font.signOf(code)?.id ?? 0, letter });
const [ACROSS, CELL] = [16, 46];
const height = Math.ceil(signs.length / ACROSS) * CELL + 30;
const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, ACROSS * CELL, height], false);
pixmap.clear(255);
const device = new mupdf.DrawDevice(mupdf.Matrix.identity, pixmap);
const write = (text: (text: mupdf.Text) => void, colour: [number, number, number]) => {
  const own = new mupdf.Text();
  text(own);
  device.fillText(own, mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, colour, 1);
};
write(
  (text) => text.showString(label, [12, 0, 0, -12, 6, 18], `${font.name}, ${font.kind}`),
  [0, 0, 0],
);
for (const [at, { id, letter }] of signs.entries()) {
  const [x, y] = [(at % ACROSS) * CELL + 4, 30 + Math.floor(at / ACROSS) * CELL + 34];
  write(
    (text) => {
      text.showGlyph(drawn, [26, 0, 0, -26, x + 14, y], id, letter.codePointAt(0) ?? 0);
    },
    [0, 0, 0],
  );
  write((text) => text.showString(label, [9, 0, 0, -9, x, y - 18], letter), [0.8, 0, 0]);
}
device.close();
mkdirSync(own, { recursive: true });
const to = path.join(own, `sheet-${name}-${page}-${nth}.png`);
writeFileSync(to, pixmap.asPNG());
console.log(to, `${String(signs.length)} letters`);
