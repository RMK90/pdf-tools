import type * as mupdf from 'mupdf';
import { FontSheet, number } from '../text/font-sheet.ts';
import type { TextFonts } from '../text/fonts.ts';
import { shapeText, type ShapedText } from '../text/shape.ts';
import { directionOf, wrapText } from '../text/wrap.ts';

/** Letters of the encoding that the fonts of forms have (WinAnsi). The engine writes these well. */
export const canBeWrittenByEngine = (text: string): boolean =>
  /^[\n\r\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/.test(text);

interface Settings {
  readonly sheet: FontSheet;
  readonly fonts: TextFonts;
  readonly isMultiline: boolean;
}

/** Between the text and the edge of the field, in points. */
const PADDING = 2;
/** For fields that leave the size to the reader. */
const LARGEST_AUTOMATIC = 12;
const SMALLEST = 4;

/** Draws a value into a field with the fonts for stamps. */
export function writeAppearance(
  document: mupdf.PDFDocument,
  widget: mupdf.PDFObject,
  text: string,
  { sheet, fonts, isMultiline }: Settings,
): void {
  const { width, height, turn } = roomOf(widget);
  const { size: wanted, color } = styleOf(widget);
  const direction = directionOf(text);
  const room = Math.max(width - 2 * PADDING, 1);

  const shape = (size: number): ShapedText => {
    const style = { size, direction, align: alignOf(widget, direction) } as const;
    const lines = isMultiline
      ? wrapText(text, room, (line) => shapeText(fonts, line, style).width).join('\n')
      : text.replaceAll('\n', ' ');
    return shapeText(fonts, lines, style);
  };
  const isAutomatic = wanted === 0;
  let size = isAutomatic ? Math.min(LARGEST_AUTOMATIC, Math.max(height * 0.6, SMALLEST)) : wanted;
  let shaped = shape(size);
  while (isAutomatic && size > SMALLEST && (shaped.width > room || shaped.height > height)) {
    size = Math.max(size * 0.9, SMALLEST);
    shaped = shape(size);
  }

  const toRight = {
    start: direction === 'rtl' ? 1 : 0,
    center: 0.5,
    end: direction === 'rtl' ? 0 : 1,
  };
  const x = PADDING + (room - shaped.width) * toRight[alignOf(widget, direction)];
  const y = isMultiline ? height - PADDING - shaped.height : (height - shaped.height) / 2;
  const inside = `1 1 ${number(width - 2)} ${number(height - 2)} re W n`;
  const content = [
    `/Tx BMC q ${inside} ${color}`,
    `1 0 0 1 ${number(x)} ${number(y)} cm`,
    sheet.draw(shaped, size),
    'Q EMC',
  ].join('\n');

  const form = document.addStream(content, {
    Type: 'XObject',
    Subtype: 'Form',
    BBox: [0, 0, width, height],
    Matrix: turn,
    Resources: { Font: sheet.dictionary() },
  });
  widget.put('AP', { N: form });
}

/** The size of a field as it is read, and the matrix that turns it onto the page. */
function roomOf(widget: mupdf.PDFObject) {
  const [a = 0, b = 0, c = 0, d = 0] = [0, 1, 2, 3].map((at) => widget.get('Rect', at).asNumber());
  const [wide, high] = [Math.abs(c - a), Math.abs(d - b)];
  const rotation = widget.get('MK', 'R');
  const turns = rotation.isNumber() ? (((rotation.asNumber() / 90) % 4) + 4) % 4 : 0;
  const matrices = [
    [1, 0, 0, 1, 0, 0],
    [0, 1, -1, 0, 0, 0],
    [-1, 0, 0, -1, 0, 0],
    [0, -1, 1, 0, 0, 0],
  ];
  const [width, height] = turns % 2 === 0 ? [wide, high] : [high, wide];
  return { width, height, turn: matrices[turns] ?? matrices[0] };
}

/** Size and colour, from the operators that a form gives for its text. */
function styleOf(widget: mupdf.PDFObject): { readonly size: number; readonly color: string } {
  const own = widget.getInheritable('DA');
  const operators = own.isString() ? own.asString() : '';
  const size = /(-?[\d.]+)\s+Tf/.exec(operators)?.[1];
  const color = /(?:-?[\d.]+\s+){1,4}(?:g|rg|k)\b/.exec(operators.replace(/^.*Tf/, ''))?.[0];
  return { size: Math.abs(Number(size ?? 0)), color: color ?? '0 g' };
}

/** Fields say left, centre or right. Arabic begins at the right unless the form says otherwise. */
function alignOf(widget: mupdf.PDFObject, direction: 'ltr' | 'rtl'): 'start' | 'center' | 'end' {
  const quadding = widget.getInheritable('Q');
  const value = quadding.isNumber() ? quadding.asNumber() : 0;
  if (value === 1) return 'center';
  if (value === 2) return direction === 'rtl' ? 'start' : 'end';
  return 'start';
}
