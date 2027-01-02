import type * as mupdf from 'mupdf';
import { inVisualOrder, levelsOf } from '../text/bidi.ts';
import { FontSheet, number } from '../text/font-sheet.ts';
import type { TextFonts } from '../text/fonts.ts';
import { shapeText, type ShapedText } from '../text/shape.ts';
import { directionOf } from '../text/wrap.ts';
import { cellsOf, frameOf } from './frame.ts';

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

/**
 * Draws a value into a field: the frame and the background first, then the words, with the fonts for stamps. Nothing
 * but the frame for a field whose value must not be in the file.
 */
export function writeAppearance(
  document: mupdf.PDFDocument,
  widget: mupdf.PDFObject,
  text: string,
  settings: Settings | undefined,
): void {
  const { width, height, turn } = roomOf(widget);
  const cells = cellsOf(widget);
  const { behind, edge, line } = frameOf(widget, width, height, cells);
  const fonts = settings?.sheet;
  const words =
    settings === undefined || text === ''
      ? ''
      : cells === undefined
        ? wordsOf(widget, text, settings, { width, height, edge })
        : lettersOf(widget, text, settings, { width, height, line, cells });
  const form = document.addStream([behind, words].filter(Boolean).join('\n'), {
    Type: 'XObject',
    Subtype: 'Form',
    BBox: [0, 0, width, height],
    Matrix: turn,
    Resources: words === '' || fonts === undefined ? {} : { Font: fonts.dictionary() },
  });
  widget.put('AP', { N: form });
}

/**
 * The engine draws every frame as a plain line, so its own is taken out of what it has drawn and ours put in. What is
 * left are the operators for the words, which begin with the first "BT".
 */
export function putFrame(widget: mupdf.PDFObject): void {
  const look = widget.get('AP', 'N');
  const { width, height } = roomOf(widget);
  const cells = cellsOf(widget);
  const { behind, edge, line } = frameOf(widget, width, height, cells);
  // As bytes: the letters are in the encoding of the font.
  const drawn = Array.from(look.readStream().asUint8Array(), (byte) =>
    String.fromCharCode(byte),
  ).join('');
  const [from, to] = [drawn.search(/\bBT\s/), drawn.lastIndexOf('ET')];
  // It knows of no slopes, and would begin right where they end.
  const aside = edge > line && cells === undefined ? 1 - quaddingOf(widget) : 0;
  const moved = `1 0 0 1 ${String(aside)} 0 cm ${drawn.slice(from, to + 2)}`;
  const words = from < 0 || to < from ? '' : marked(moved, { width, height, edge });
  const content = [behind, words].filter(Boolean).join('\n');
  look.writeStream(Uint8Array.from(content, (letter) => letter.charCodeAt(0)));
}

interface Room {
  readonly width: number;
  readonly height: number;
  readonly edge: number;
}

/** The words of a field, marked as such, and only where the frame leaves room. */
function marked(content: string, { width, height, edge }: Room): string {
  const inside = [edge, edge, width - 2 * edge, height - 2 * edge].map(number).join(' ');
  return `/Tx BMC q ${inside} re W n\n${content}\nQ EMC`;
}

function wordsOf(
  widget: mupdf.PDFObject,
  text: string,
  { sheet, fonts, isMultiline }: Settings,
  space: Room,
): string {
  const { width, height } = space;
  const padding = Math.max(PADDING, space.edge + 1);
  const { size: wanted, color } = styleOf(widget);
  const direction = directionOf(text);
  const room = Math.max(width - 2 * padding, 1);

  const shape = (size: number): ShapedText => {
    const style = { size, direction, align: alignOf(widget, direction) } as const;
    return isMultiline
      ? shapeText(fonts, text, { ...style, maxWidth: room })
      : shapeText(fonts, text.replaceAll('\n', ' '), style);
  };
  const isAutomatic = wanted === 0;
  let size = isAutomatic ? automaticSize(height) : wanted;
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
  const x = padding + (room - shaped.width) * toRight[alignOf(widget, direction)];
  // In a field as low as one line, the first line stands in the middle too. Below the edge nobody would see it.
  const above = Math.min(padding, (height - shaped.height / shaped.lines.length) / 2);
  const y = isMultiline ? height - above - shaped.height : (height - shaped.height) / 2;
  const drawn = [`${color} 1 0 0 1 ${number(x)} ${number(y)} cm`, sheet.draw(shaped, size)];
  return marked(drawn.join('\n'), space);
}

/** One letter in the middle of each cell, each by itself. Arabic fills the cells from the right. */
function lettersOf(
  widget: mupdf.PDFObject,
  text: string,
  { sheet, fonts }: Settings,
  { width, height, line, cells }: Omit<Room, 'edge'> & { line: number; cells: number },
): string {
  const { size: wanted, color } = styleOf(widget);
  const size = wanted === 0 ? automaticSize(height) : wanted;
  const direction = directionOf(text);
  const letters = Array.from(text).slice(0, cells);
  const levels = levelsOf(letters, direction);
  const inOrder = inVisualOrder(letters.map((letter, at) => ({ letter, level: levels[at] ?? 0 })));
  const step = (width - 2 * line) / cells;
  const first = direction === 'rtl' ? cells - inOrder.length : 0;
  const drawn = inOrder.flatMap(({ letter }, at) => {
    if (letter.trim() === '') return [];
    const shaped = shapeText(fonts, letter, { size, direction, align: 'start' });
    const x = line + (first + at + 0.5) * step - shaped.width / 2;
    const y = (height - shaped.height) / 2;
    return [`q 1 0 0 1 ${number(x)} ${number(y)} cm`, sheet.draw(shaped, size), 'Q'];
  });
  return marked([color, ...drawn].join('\n'), { width, height, edge: line });
}

const automaticSize = (height: number) =>
  Math.min(LARGEST_AUTOMATIC, Math.max(height * 0.6, SMALLEST));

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
  const value = quaddingOf(widget);
  if (value === 1) return 'center';
  if (value === 2) return direction === 'rtl' ? 'start' : 'end';
  return 'start';
}

/** 0 for left, 1 for centre and 2 for right. */
function quaddingOf(widget: mupdf.PDFObject): number {
  const quadding = widget.getInheritable('Q');
  return quadding.isNumber() ? quadding.asNumber() : 0;
}
