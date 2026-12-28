import { readFileSync } from 'node:fs';
import { fontFiles } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { shape } from './arabic.ts';

/** What stands under every box. */
export const BOXED = 'TIGHTBOX 5521 Peter Secret Lastname';
export const BOXED_ARABIC = 'هذا نص عربي بسيط للاختبار';
/** How far the box reaches above the tallest letter, in points. Below nothing, the tops stick out. */
export const TOPS = Array.from({ length: 13 }, (_, at) => at * 0.5 - 2);
const covers = ['black', 'grey', 'white', 'picture'] as const;
const SIZE = 11;
/** The lines stand on every fraction of a pixel. */
const APART = 48.3;

export interface BoxedCase {
  readonly name: 'helvetica' | 'tall' | 'arabic';
  readonly text: string;
}
/** Helvetica is not in the file. The letters of the second one stand higher than its capitals. */
export const boxedCases: readonly BoxedCase[] = [
  { name: 'helvetica', text: BOXED },
  { name: 'tall', text: BOXED },
  { name: 'arabic', text: BOXED_ARABIC },
];

/** A page for each kind of box, with a line for each height of it. The text is black on white. */
export function boxedPdf({ name, text }: BoxedCase): {
  readonly bytes: Uint8Array<ArrayBuffer>;
  /** How a string of the file writes a space. */
  readonly space: string;
} {
  const document = new mupdf.PDFDocument();
  const font =
    name === 'helvetica'
      ? new mupdf.Font('Helvetica')
      : new mupdf.Font(name, readFileSync(name === 'tall' ? fontFiles.latin : fontFiles.arabic));
  const isOwn = name !== 'helvetica';
  const letters = name === 'arabic' ? shape(text).reverse() : Array.from(text);
  const code = (letter: string) =>
    isOwn
      ? font
          .encodeCharacter(letter.codePointAt(0) ?? 0)
          .toString(16)
          .padStart(4, '0')
      : Buffer.from(letter, 'latin1').toString('hex');
  const [low, high] = reach(font, letters);
  const resources = document.newDictionary();
  resources.put('Font', {
    F: isOwn ? document.addFont(font) : document.addSimpleFont(font, 'Latin'),
  });
  const grey = new mupdf.Pixmap(mupdf.ColorSpace.DeviceGray, [0, 0, 2, 2], false);
  grey.getPixels().set([90, 120, 150, 180]);
  resources.put('XObject', { Im: document.addImage(new mupdf.Image(grey)) });
  for (const cover of covers) {
    const lines = TOPS.map((top, at) => {
      const y = 760 - at * APART;
      const [from, height] = [y + low * SIZE - 0.5, (high - low) * SIZE + 0.5 + top];
      const area = `70 ${from.toFixed(3)} 300 ${height.toFixed(3)}`;
      const box =
        cover === 'picture'
          ? `300 0 0 ${height.toFixed(3)} 70 ${from.toFixed(3)} cm /Im Do`
          : `${{ black: '0', grey: '0.5', white: '1' }[cover]} g ${area} re f`;
      return `0 g BT /F ${String(SIZE)} Tf 72 ${y.toFixed(3)} Td <${letters.map(code).join('')}> Tj ET q ${box} Q`;
    });
    document.insertPage(-1, document.addPage([0, 0, 595, 842], 0, resources, lines.join('\n')));
  }
  const bytes = document.saveToBuffer('compress').asUint8Array().slice();
  document.destroy();
  return {
    bytes: new Uint8Array(bytes),
    space: Buffer.from(code(' '), 'hex').toString('latin1'),
  };
}

/** The lowest and the highest ink of these letters, at size 1. */
function reach(font: mupdf.Font, letters: readonly string[]): readonly [number, number] {
  const ZOOM = 1000;
  const boxes = letters
    .filter((letter) => letter !== ' ')
    .map((letter) => {
      const alone = new mupdf.Text();
      const glyph = font.encodeCharacter(letter.codePointAt(0) ?? 0);
      alone.showGlyph(font, mupdf.Matrix.identity, glyph, 0);
      const none = null as unknown as mupdf.StrokeState;
      const [, y0, , y1] = alone.getBounds(none, mupdf.Matrix.scale(ZOOM, ZOOM));
      return [(y0 + 1) / ZOOM, (y1 - 1) / ZOOM] as const;
    });
  return [Math.min(...boxes.map(([low]) => low)), Math.max(...boxes.map(([, top]) => top))];
}
