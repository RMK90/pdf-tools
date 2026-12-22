import * as mupdf from 'mupdf';
import { EngineError } from '../engine.ts';
import { pairBrackets } from './brackets.ts';
import type { FontName, TextFonts } from './fonts.ts';

export interface TextStyle {
  /** In points. */
  readonly size: number;
  /** Where lines begin, and how neighbouring runs of both directions are ordered. */
  readonly direction: 'ltr' | 'rtl';
  readonly align: 'start' | 'center' | 'end';
}

export interface Glyph {
  readonly font: FontName;
  /** Its number in the font. */
  readonly glyph: number;
  /** The letters it stands for. */
  readonly text: string;
  /** From the left and the bottom of the box, in points. */
  readonly x: number;
  readonly y: number;
}

/** Text as glyphs in a box, in the order they are written: from left to right in each line. */
export interface ShapedText {
  readonly glyphs: readonly Glyph[];
  readonly width: number;
  readonly height: number;
}

/** Of the size of the text. Leaves room for marks above and below Arabic letters. */
const LINE_HEIGHT = 1.6;
const BASELINE = 1.12;

/** Text is laid out at this size and scaled, so that the width of the page below is enough. */
const LAYOUT_SIZE = 20;
const LAYOUT_WIDTH = 30_000;

/**
 * Turns text into glyphs with the layout engine of MuPDF, which joins Arabic letters, places
 * marks and orders runs of both directions. Lines break only where the text has a line break.
 */
export function shapeText(fonts: TextFonts, text: string, style: TextStyle): ShapedText {
  const { size, direction, align } = style;
  const lines = text
    .replaceAll('\t', ' ')
    .split(/\r\n?|\n/)
    .map((line) => shapeLine(fonts, line, direction));
  const scale = size / LAYOUT_SIZE;
  const width = Math.max(...lines.map((line) => line.width)) * scale;
  const toRight = {
    start: direction === 'rtl' ? 1 : 0,
    center: 0.5,
    end: direction === 'rtl' ? 0 : 1,
  };
  const pitch = LINE_HEIGHT * size;
  return {
    width,
    height: lines.length * pitch,
    glyphs: lines.flatMap((line, index) => {
      const left = (width - line.width * scale) * toRight[align];
      const baseline = (lines.length - index) * pitch - BASELINE * size;
      return line.glyphs.map((glyph) => ({
        ...glyph,
        x: left + glyph.x * scale,
        y: baseline + glyph.y * scale,
      }));
    }),
  };
}

interface Placed {
  readonly font: FontName;
  readonly glyph: number;
  text: string;
  readonly x: number;
  readonly y: number;
  readonly isRtl: boolean;
  readonly run: number;
}

function shapeLine(
  fonts: TextFonts,
  line: string,
  direction: TextStyle['direction'],
): { readonly glyphs: readonly Omit<Placed, 'isRtl' | 'run'>[]; readonly width: number } {
  if (line === '') return { glyphs: [], width: 0 };
  if (/\p{Cc}/u.test(line)) throw new EngineError('unsupported-text');
  const placed = layOut(fonts, pairBrackets(line, direction), direction);
  const right = Math.max(...placed.map((glyph) => glyph.x + advanceOf(fonts, glyph)));
  const left = Math.min(...placed.map(({ x }) => x));
  return {
    width: right - left,
    glyphs: inWritingOrder(fonts, placed).map(({ font, glyph, text, x, y }) => ({
      font,
      glyph,
      text,
      x: x - left,
      y,
    })),
  };
}

const advanceOf = (fonts: TextFonts, { font, glyph }: Pick<Placed, 'font' | 'glyph'>) =>
  fonts[font].font.advanceGlyph(glyph) * LAYOUT_SIZE;

function layOut(fonts: TextFonts, line: string, direction: TextStyle['direction']): Placed[] {
  mupdf.installLoadFontFunction((name, script) => {
    if (name === 'latin') return fonts.latin.font;
    return script === 'Arabic' ? fonts.arabic.font : null;
  });
  // The parser would read "&amp;amp;" twice, so what follows an ampersand is kept apart from it.
  const escaped = line.replace(/[&<]/g, (sign) => (sign === '<' ? '&lt;' : '&amp;<span></span>'));
  const html = `<html><head><style>@page { margin: 0 } body { margin: 0; font-family: latin } p { margin: 0; white-space: pre; font-size: ${String(LAYOUT_SIZE)}px }</style></head><body><p dir="${direction}">${escaped}</p></body></html>`;
  const document = mupdf.Document.openDocument(new TextEncoder().encode(html), 'text/html');
  try {
    document.layout(LAYOUT_WIDTH, 1000, LAYOUT_SIZE);
    const page = document.loadPage(0);
    try {
      return read(fonts, page);
    } finally {
      page.destroy();
    }
  } finally {
    document.destroy();
  }
}

function read(fonts: TextFonts, page: mupdf.Page): Placed[] {
  const placed: Placed[] = [];
  let run = 0;
  let baseline: number | undefined;
  const strange: number[] = [];
  const nameOf = (font: mupdf.Font): FontName | undefined =>
    (['arabic', 'latin'] as const).find((name) => fonts[name].font.pointer === font.pointer);
  const device = new mupdf.Device({
    fillText(text) {
      text.walk({
        beginSpan() {
          run++;
        },
        showGlyph(font, matrix, glyph, unicode, _mode, level) {
          // Marks of direction have done their work.
          if (unicode === 0x200e || unicode === 0x200f) return;
          const letter = unicode < 0 ? '' : String.fromCodePoint(unicode);
          if (glyph < 0) {
            // One more letter of a glyph that stands for several.
            const last = placed.at(-1);
            if (last !== undefined) last.text += letter;
            return;
          }
          const name = nameOf(font);
          if (name === undefined || glyph === 0) {
            strange.push(unicode);
            return;
          }
          const [, , , , x, y] = matrix;
          // Letters rest on the line. Marks are placed from it.
          baseline ??= y;
          const isRtl = level % 2 === 1;
          placed.push({ font: name, glyph, text: letter, x, y: baseline - y, isRtl, run });
        },
      });
    },
  });
  try {
    page.run(device, mupdf.Matrix.identity);
    device.close();
  } finally {
    device.destroy();
  }
  if (strange.length > 0 || placed.length === 0) throw new EngineError('unsupported-text');
  return placed;
}

/**
 * The order in which programs that make PDFs write glyphs, and in which readers expect them when
 * someone searches or copies: every line from left to right, also where it reads the other way.
 */
function inWritingOrder(fonts: TextFonts, placed: readonly Placed[]): Placed[] {
  const runs: Placed[][] = [];
  for (const glyph of placed) {
    const last = runs.at(-1);
    if (last?.[0]?.run === glyph.run && last[0].isRtl === glyph.isRtl) last.push(glyph);
    else runs.push([glyph]);
  }
  const left = (run: readonly Placed[]) => Math.min(...run.map(({ x }) => x));
  return runs
    .sort((one, other) => left(one) - left(other))
    .flatMap((run) =>
      run[0]?.isRtl === true ? run.toReversed().flatMap((glyph) => oneByOne(fonts, glyph)) : run,
    );
}

/**
 * Readers turn right-to-left text around letter by letter, which would swap the letters of a glyph
 * that stands for two, such as lam-alef. So the glyph stands for the first, and blanks on top of
 * it for the others.
 */
function oneByOne(fonts: TextFonts, glyph: Placed): Placed[] {
  const [first = '', ...others] = glyph.text;
  if (others.length === 0) return [glyph];
  const step = advanceOf(fonts, glyph) / (others.length + 1);
  const blank = fonts[glyph.font].font.encodeCharacter(' '.charCodeAt(0));
  return [
    ...others
      .reverse()
      .map((text, index) => ({ ...glyph, glyph: blank, text, x: glyph.x + step * index })),
    { ...glyph, text: first },
  ];
}
