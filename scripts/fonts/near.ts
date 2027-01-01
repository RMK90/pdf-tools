import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { inFonts, officePdf } from '../../fixtures/office.ts';
import { Fonts } from '../../packages/pdf-core/src/lines/font.ts';
import { Letters } from '../../packages/pdf-core/src/lines/letters.ts';
import { isNear, likenesses, type Likeness } from '../../packages/pdf-core/src/lines/near.ts';
import { ownFonts } from '../../packages/pdf-core/src/lines/own-fonts.ts';
import { linesOf } from '../../packages/pdf-core/src/lines/page-lines.ts';
import { fontFiles, lineFontFiles } from '../../packages/pdf-core/src/text/font-files.ts';
import { mapLineFonts } from '../../packages/pdf-core/src/text/line-font-set.ts';

/**
 * Which font of ours stands near the fonts of a computer, and how near (docs/tools/edit-pdf-line.md, "A font of
 * ours"). With --out it draws a line of each above the same line in ours. Nothing of those fonts is kept.
 *
 *   node scripts/fonts/near.ts C:/Windows/Fonts/arial.ttf … [--out=<folder>]
 */
const files = process.argv.slice(2).filter((one) => !one.startsWith('--'));
const out = process.argv.find((one) => one.startsWith('--out='))?.slice('--out='.length);
const SAMPLE =
  'Dear Mr and Mrs Harper, thank you for your letter of 27 March. We owe you 1,384.50.';

const text = (name: string, file: string) => ({
  ...{ font: new mupdf.Font(name, readFileSync(file)), title: name, stem: 80 },
});
const own = ownFonts(mupdf, {
  text: {
    latin: text('NotoSans-Regular', fontFiles.latin),
    latinBold: text('NotoSans-Bold', fontFiles.latinBold),
  },
  lines: mapLineFonts(lineFontFiles, (file) => new Uint8Array(readFileSync(file))),
});

const found = files.flatMap((file) => {
  const pdf = inFonts([file, file], () =>
    officePdf([{ runs: [{ text: SAMPLE, x: 40, y: 700 }] }], 'writer'),
  );
  const { lines } = linesOf(new mupdf.PDFDocument(pdf).findPage(0), new Fonts(mupdf));
  const font = lines[0]?.letters[0]?.glyph.show.font;
  if (font === undefined) return [];
  const all = likenesses(mupdf, font, new Letters(lines).codesOf(font), own);
  const best = all.find(isNear) ?? all[0];
  return best === undefined ? [] : [{ file, best }];
});
found.sort((a, b) => a.best.apart - b.best.apart);

const describe = ({
  own: { title },
  apart,
  worst,
  ink,
  feet,
  size,
  stretch,
  isSameWidth,
}: Likeness) =>
  `${title}, apart ${apart.toFixed(3)}, worst letter ${worst.toFixed(2)}, ink ${ink.toFixed(2)}, feet ${feet.toFixed(2)}, ` +
  `size ${size.toFixed(2)}, width ${stretch.toFixed(2)}${isSameWidth ? ' as made' : ''}`;
for (const { file, best } of found)
  console.log(
    `${isNear(best) ? 'near' : 'far '} ${path.basename(file).padEnd(16)} ${describe(best)}`,
  );

if (out !== undefined) {
  mkdirSync(out, { recursive: true });
  const [HIGH, PAGE, SCALE] = [44, 14, 2.4];
  for (let first = 0; first < found.length; first += PAGE) {
    const some = found.slice(first, first + PAGE);
    const pixmap = new mupdf.Pixmap(
      mupdf.ColorSpace.DeviceRGB,
      [0, 0, 560 * SCALE, some.length * HIGH * SCALE],
      false,
    );
    pixmap.clear(255);
    const device = new mupdf.DrawDevice(mupdf.Matrix.scale(SCALE, SCALE), pixmap);
    const write = (font: mupdf.Font, words: string, [size, wide]: readonly number[], y: number) => {
      const line = new mupdf.Text();
      let x = 10;
      for (const letter of words) {
        const glyph = font.encodeCharacter(letter.codePointAt(0) ?? 0);
        const across = (size ?? 1) * (wide ?? 1);
        line.showGlyph(font, [across, 0, 0, -(size ?? 1), x, y], glyph, 0, 0);
        x += font.advanceGlyph(glyph) * across;
      }
      device.fillText(line, mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, [0], 1);
    };
    const notes = new mupdf.Font('Helvetica');
    for (const [nth, { file, best }] of some.entries()) {
      const top = nth * HIGH;
      const note = `${isNear(best) ? 'near' : 'FAR'} ${path.basename(file)}: ${describe(best)}`;
      write(notes, note, [6.5, 1], top + 8);
      write(new mupdf.Font(file, readFileSync(file)), SAMPLE, [11, 1], top + 21);
      write(best.own.font, SAMPLE, [11 * best.size, best.stretch], top + 35);
    }
    device.close();
    writeFileSync(path.join(out, `near-${String(first / PAGE + 1)}.png`), pixmap.asPNG());
  }
}
