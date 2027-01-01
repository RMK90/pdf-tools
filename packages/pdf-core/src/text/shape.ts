import * as mupdf from 'mupdf';
import { EngineError } from '../engine.ts';
import { inVisualOrder, levelsOf, levelsOfLine } from './bidi.ts';
import type { FontName } from './font-set.ts';
import { fontNamed, type TextFonts } from './fonts.ts';
import { asOneSign } from './pairs.ts';
import { directionOf, fitText } from './wrap.ts';

export interface TextStyle {
  /** In points. */
  readonly size: number;
  /**
   * Where lines begin, and how neighbouring runs of both directions are ordered. "auto" takes it
   * from the first letter of each paragraph.
   */
  readonly direction: 'ltr' | 'rtl' | 'auto';
  readonly align: 'start' | 'center' | 'end';
  /** In points. Longer lines are broken. Without it, only where the text has a line break. */
  readonly maxWidth?: number;
  /** With letters from the bold fonts, which not every tool brings. */
  readonly bold?: boolean;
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
  /** Its position in the list of lines. */
  readonly line: number;
}

/** Text as glyphs in a box, in the order in which the text is read. */
export interface ShapedText {
  /** What each line says. */
  readonly lines: readonly string[];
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
 * Turns text into glyphs with the layout engine of MuPDF, which joins Arabic letters and places marks. The
 * order of what runs both ways is ours ("bidi.ts"), so that it is the one that browsers show.
 */
export function shapeText(fonts: TextFonts, text: string, style: TextStyle): ShapedText {
  const { size, align, maxWidth, bold = false } = style;
  const scale = size / LAYOUT_SIZE;
  const lines = text
    .replaceAll('\t', ' ')
    .split(/\r\n?|\n/)
    .flatMap((paragraph) => {
      const direction = style.direction === 'auto' ? directionOf(paragraph) : style.direction;
      const letters = Array.from(paragraph);
      // Of the whole paragraph: what a line begins with can depend on the line before.
      const levels = levelsOf(letters, direction);
      const shape = (piece: string) => shapeLine(fonts, runsOf(Array.from(piece), direction), bold);
      const pieces =
        maxWidth === undefined
          ? [{ text: paragraph, from: 0 }]
          : fitText(paragraph, maxWidth / scale, (piece) => shape(piece).width);
      return pieces.map(({ text: own, from }) => {
        const start = Array.from(paragraph.slice(0, from)).length;
        const part = [start, start + Array.from(own).length] as const;
        const runs = runsOf(
          Array.from(own),
          direction,
          levelsOfLine(letters, levels, direction, part),
        );
        // Nothing but marks that nobody sees.
        if (runs.length === 0 && own !== '') throw new EngineError('unsupported-text');
        return { ...shapeLine(fonts, runs, bold), text: own, direction };
      });
    });
  const width = Math.max(...lines.map((line) => line.width)) * scale;
  const pitch = LINE_HEIGHT * size;
  return {
    lines: lines.map((line) => line.text),
    width,
    height: lines.length * pitch,
    glyphs: lines.flatMap((line, index) => {
      const startsRight = line.direction === 'rtl' ? 1 : 0;
      const toRight = { start: startsRight, center: 0.5, end: 1 - startsRight };
      const left = (width - line.width * scale) * toRight[align];
      const baseline = (lines.length - index) * pitch - BASELINE * size;
      return line.glyphs.map((glyph) => ({
        ...glyph,
        x: left + glyph.x * scale,
        y: baseline + glyph.y * scale,
        line: index,
      }));
    }),
  };
}

type Direction = 'ltr' | 'rtl';

/** Letters, digits and signs of Arabic writing, also those that it shares with others. */
const ARABIC = /\p{Script_Extensions=Arabic}/u;

interface Placed {
  readonly font: FontName;
  readonly glyph: number;
  text: string;
  readonly x: number;
  readonly y: number;
}

/** A piece of a line that runs one way. */
interface Run {
  /** Even from left to right, odd from right to left. */
  readonly level: number;
  text: string;
}

/** Marks of direction. They have done their work once the order is known. */
const OF_DIRECTION = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;

/** In the order in which they are read. */
function runsOf(
  letters: readonly string[],
  direction: Direction,
  levels = levelsOf(letters, direction),
): Run[] {
  const runs: Run[] = [];
  const first = levels.find((level) => level !== undefined) ?? 0;
  for (const [at, letter] of letters.entries()) {
    if (OF_DIRECTION.test(letter)) continue;
    const last = runs.at(-1);
    // One without a level, such as the sign that keeps two letters apart, belongs to the letter before.
    const level = levels[at] ?? last?.level ?? first;
    if (last?.level === level) last.text += letter;
    else runs.push({ level, text: letter });
  }
  return runs;
}

/** Glyphs in the order in which they are read, each where it is seen. */
function shapeLine(
  fonts: TextFonts,
  runs: readonly Run[],
  bold: boolean,
): { readonly glyphs: readonly Placed[]; readonly width: number } {
  if (runs.length === 0) return { glyphs: [], width: 0 };
  if (runs.some(({ text }) => /\p{Cc}/u.test(text))) throw new EngineError('unsupported-text');
  const laid = layOut(fonts, runs, bold).map((placed, nth) => {
    const right = Math.max(...placed.map((glyph) => glyph.x + advanceOf(fonts, glyph)));
    const left = Math.min(...placed.map(({ x }) => x));
    return { level: runs[nth]?.level ?? 0, placed, left, width: right - left, nth };
  });
  let width = 0;
  const starts = new Map<number, number>();
  for (const run of inVisualOrder(laid)) {
    starts.set(run.nth, width);
    width += run.width;
  }
  return {
    width,
    glyphs: laid.flatMap(({ level, placed, left, nth }) =>
      placed
        .flatMap((glyph, at) =>
          level % 2 === 1 ? oneByOne(fonts, glyph, placed[at + 1]) : [glyph],
        )
        .map((glyph) => ({ ...glyph, x: glyph.x - left + (starts.get(nth) ?? 0) })),
    ),
  };
}

const advanceOf = (fonts: TextFonts, { font, glyph }: Pick<Placed, 'font' | 'glyph'>) =>
  fontNamed(fonts, font).font.advanceGlyph(glyph) * LAYOUT_SIZE;

/** Each run by itself, on a page of its own, so that nothing of MuPDF puts them in an order. */
function layOut(fonts: TextFonts, runs: readonly Run[], bold: boolean): Placed[][] {
  const [arabic, latin] = bold
    ? (['arabicBold', 'latinBold'] as const)
    : (['arabic', 'latin'] as const);
  const own = [arabic, latin].map((name) => [name, fontNamed(fonts, name).font] as const);
  mupdf.installLoadFontFunction((name) => own.find(([one]) => one === name)?.[1] ?? null);
  // The engine remembers one font for all Arabic text, bold or not, once it had to look for one
  // itself. So the letters that need it name it.
  const isArabic = (letter: string) =>
    ARABIC.test(letter) &&
    fontNamed(fonts, latin).font.encodeCharacter(letter.codePointAt(0) ?? 0) === 0;
  const paragraphs = runs.map(({ level, text }) => {
    const parts: { readonly isArabic: boolean; text: string }[] = [];
    for (const letter of text) {
      const [last, is] = [parts.at(-1), isArabic(letter)];
      if (last?.isArabic === is) last.text += letter;
      else parts.push({ isArabic: is, text: letter });
    }
    // The parser would read "&amp;amp;" twice, so what follows an ampersand is kept apart from it.
    // Never by "b" or a bold style: the engine would thicken the letters of the font from then on.
    const escaped = parts
      .map((part) =>
        part.isArabic
          ? `<span>${part.text}</span>`
          : part.text.replace(/[&<]/g, (sign) => (sign === '<' ? '&lt;' : '&amp;<span></span>')),
      )
      .join('');
    return `<p dir="${level % 2 === 1 ? 'rtl' : 'ltr'}">${escaped}</p>`;
  });
  const html = `<html><head><style>@page { margin: 0 } body { margin: 0; font-family: ${latin} } span { font-family: ${arabic} } p { margin: 0; white-space: pre; font-size: ${String(LAYOUT_SIZE)}px; page-break-after: always }</style></head><body>${paragraphs.join('')}</body></html>`;
  const document = mupdf.Document.openDocument(new TextEncoder().encode(html), 'text/html');
  try {
    document.layout(LAYOUT_WIDTH, 1000, LAYOUT_SIZE);
    return runs.map((_, at) => {
      const page = document.loadPage(at);
      try {
        return read(own, page);
      } finally {
        page.destroy();
      }
    });
  } finally {
    document.destroy();
  }
}

function read(fonts: readonly (readonly [FontName, mupdf.Font])[], page: mupdf.Page): Placed[] {
  const placed: Placed[] = [];
  let baseline: number | undefined;
  const strange: number[] = [];
  const nameOf = (font: mupdf.Font): FontName | undefined =>
    fonts.find(([, one]) => one.pointer === font.pointer)?.[0];
  const device = new mupdf.Device({
    fillText(text) {
      text.walk({
        showGlyph(font, matrix, glyph, unicode) {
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
          placed.push({ font: name, glyph, text: letter, x, y: baseline - y });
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
 * Of a run from right to left. Some readers turn the letters of a glyph that stands for several around, such as those of
 * lam-alef. So it stands for the one sign that Unicode has for them (docs/studies/arabic-text.md, rule 3).
 * Without such a sign, or with a vowel mark, it stands for the first, and blanks on top of it for the
 * others: a mark after the one sign would go to the wrong letter in our own "pdf-to-text".
 */
function oneByOne(fonts: TextFonts, glyph: Placed, next: Placed | undefined): Placed[] {
  const hasMark = /^\p{M}/u.test(next?.text ?? '');
  const text = hasMark ? glyph.text : asOneSign(glyph.text);
  const [first = '', ...others] = text;
  if (others.length === 0) return [{ ...glyph, text }];
  const step = advanceOf(fonts, glyph) / (others.length + 1);
  const blank = fontNamed(fonts, glyph.font).font.encodeCharacter(' '.charCodeAt(0));
  return [
    { ...glyph, text: first },
    ...others.map((letter, index) => ({
      ...glyph,
      glyph: blank,
      text: letter,
      x: glyph.x + step * (others.length - 1 - index),
    })),
  ];
}
