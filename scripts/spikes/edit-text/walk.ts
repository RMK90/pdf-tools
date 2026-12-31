import type * as mupdf from 'mupdf';
import {
  nameOf,
  numberOf,
  readOperators,
  stringBytes,
  type Token,
} from '../../../packages/pdf-core/src/redact/content.ts';
import { IDENTITY, joined, type Six } from '../../../packages/pdf-core/src/redact/shapes.ts';
import { bytesOf, contentOf, itemsOf } from '../../../packages/pdf-core/src/redact/walk.ts';
import { PageFont } from './font.ts';

type PDFObject = mupdf.PDFObject;

/** A piece of content: the page itself, or a form that it draws. */
export interface Content {
  readonly bytes: Uint8Array;
  /** The object of the form, or 0 for the page. */
  readonly form: number;
  readonly resources: PDFObject;
}

/** What stands around a text: "MCID" for screen readers, "ActualText" for what is copied. */
export interface Marks {
  readonly isTagged: boolean;
  readonly isLabelled: boolean;
}

/** One instruction that shows text, with all that decides where its letters stand. */
export interface Show {
  readonly content: Content;
  readonly operator: string;
  readonly operands: readonly Token[];
  readonly start: number;
  readonly end: number;
  readonly font: PageFont;
  readonly size: number;
  readonly letterSpace: number;
  readonly wordSpace: number;
  /** 1 is as wide as the font is made. */
  readonly stretch: number;
  readonly rise: number;
  /** 3 and 7 are not seen. */
  readonly mode: number;
  /** From the line of the text to the page. */
  readonly matrix: Six;
  readonly marks: Marks;
}

export interface Glyph {
  readonly show: Show;
  readonly code: number;
  /** Which operand holds it, and how many letters come before it there. */
  readonly token: number;
  readonly nth: number;
  /** Along the line from the start of the instruction, in the units of the line, and how far it goes. */
  readonly along: number;
  readonly advance: number;
  /** Where it stands on the page. */
  readonly x: number;
  readonly y: number;
}

/** Fonts by their object, for one file. */
export type Fonts = Map<string, PageFont>;

const DEEPEST = 12;

interface State {
  ctm: Six;
  font: PageFont | undefined;
  size: number;
  letterSpace: number;
  wordSpace: number;
  stretch: number;
  leading: number;
  rise: number;
  mode: number;
}

export interface Walk {
  readonly fonts: Fonts;
  readonly onShow: (show: Show) => void;
  /** A form that is drawn. */
  readonly onForm?: (form: number) => void;
}

export function walkText(page: PDFObject, walk: Walk): void {
  const resources = page.getInheritable('Resources');
  walkContent({ bytes: contentOf(page), form: 0, resources }, IDENTITY, walk, 0, UNMARKED);
}
const UNMARKED: Marks = { isTagged: false, isLabelled: false };

function walkContent(content: Content, start: Six, walk: Walk, depth: number, around: Marks): void {
  const { bytes, resources } = content;
  const saved: State[] = [];
  let state: State = {
    ctm: start,
    font: undefined,
    size: 0,
    letterSpace: 0,
    wordSpace: 0,
    stretch: 1,
    leading: 0,
    rise: 0,
    mode: 0,
  };
  let line: Six = IDENTITY;
  let text: Six = IDENTITY;
  const marks: Marks[] = [around];
  const known = new Map<string, PageFont | undefined>();
  const fontNamed = (name: string) => {
    if (!known.has(name)) {
      const font = resources.isDictionary() ? resources.get('Font', name) : undefined;
      if (font?.isDictionary() !== true) known.set(name, undefined);
      else {
        const key =
          font.asIndirect() === 0
            ? `${String(content.form)} ${name} ${font.toString().slice(0, 300)}`
            : String(font.asIndirect());
        const own = walk.fonts.get(key) ?? new PageFont(font);
        walk.fonts.set(key, own);
        known.set(name, own);
      }
    }
    return known.get(name);
  };
  const next = (x: number, y: number) => {
    line = joined([1, 0, 0, 1, x, y], line);
    text = line;
  };
  const show = (operator: string, operands: readonly Token[], from: number, to: number) => {
    if (state.font === undefined) return;
    const own: Show = {
      content,
      operator,
      operands,
      start: from,
      end: to,
      font: state.font,
      size: state.size,
      letterSpace: state.letterSpace,
      wordSpace: state.wordSpace,
      stretch: state.stretch,
      rise: state.rise,
      mode: state.mode,
      matrix: joined(text, state.ctm),
      marks: marks.at(-1) ?? UNMARKED,
    };
    walk.onShow(own);
    text = joined([1, 0, 0, 1, lengthOf(own), 0], text);
  };
  readOperators(bytes, (operator, operands, from, to) => {
    const [first] = operands;
    const number = (at: number) => numberOf(bytes, operands[at]);
    switch (operator) {
      case 'q':
        saved.push({ ...state });
        return;
      case 'Q':
        state = saved.pop() ?? state;
        return;
      case 'cm':
        state.ctm = joined(
          [number(0), number(1), number(2), number(3), number(4), number(5)],
          state.ctm,
        );
        return;
      case 'BT':
        line = IDENTITY;
        text = IDENTITY;
        return;
      case 'Tf':
        if (first?.kind !== 'name') return;
        state.font = fontNamed(nameOf(bytes, first));
        state.size = number(1);
        return;
      case 'Tc':
        state.letterSpace = number(0);
        return;
      case 'Tw':
        state.wordSpace = number(0);
        return;
      case 'Tz':
        state.stretch = number(0) / 100;
        return;
      case 'TL':
        state.leading = number(0);
        return;
      case 'Ts':
        state.rise = number(0);
        return;
      case 'Tr':
        state.mode = number(0);
        return;
      case 'Td':
        next(number(0), number(1));
        return;
      case 'TD':
        state.leading = -number(1);
        next(number(0), number(1));
        return;
      case 'Tm':
        line = [number(0), number(1), number(2), number(3), number(4), number(5)];
        text = line;
        return;
      case 'T*':
        next(0, -state.leading);
        return;
      case 'Tj':
      case 'TJ':
        show(operator, operands, from, to);
        return;
      case "'":
        next(0, -state.leading);
        show(operator, operands, from, to);
        return;
      case '"':
        state.wordSpace = number(0);
        state.letterSpace = number(1);
        next(0, -state.leading);
        show(operator, operands, from, to);
        return;
      case 'BMC':
      case 'BDC': {
        const last = marks.at(-1) ?? UNMARKED;
        marks.push(operator === 'BMC' ? last : marksOf(content, operands, last));
        return;
      }
      case 'EMC':
        if (marks.length > 1) marks.pop();
        return;
      case 'Do': {
        if (first?.kind !== 'name' || !resources.isDictionary() || depth >= DEEPEST) return;
        const form = resources.get('XObject', nameOf(bytes, first));
        if (!form.isStream() || form.get('Subtype').toString() !== '/Form') return;
        walk.onForm?.(form.asIndirect());
        const matrix = itemsOf(form.get('Matrix')).map((one) => one.asNumber());
        const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = matrix;
        const own = form.get('Resources');
        walkContent(
          {
            bytes: bytesOf(form),
            form: form.asIndirect(),
            resources: own.isDictionary() ? own : resources,
          },
          joined([a, b, c, d, e, f], state.ctm),
          walk,
          depth + 1,
          marks.at(-1) ?? UNMARKED,
        );
      }
    }
  });
}

function marksOf({ bytes, resources }: Content, operands: readonly Token[], last: Marks): Marks {
  const names = operands.filter(({ kind }) => kind === 'name').map((one) => nameOf(bytes, one));
  const list =
    names.length === 2 && operands.length === 2 && resources.isDictionary()
      ? resources.get('Properties', names[1] ?? '')
      : undefined;
  const has = (key: string) =>
    names.slice(1).includes(key) || (list?.isDictionary() === true && !list.get(key).isNull());
  return {
    isTagged: last.isTagged || has('MCID'),
    isLabelled: last.isLabelled || has('ActualText'),
  };
}

const isString = ({ kind }: Token) => kind === 'string' || kind === 'hex';

/** Every letter of an instruction, with its place. */
export function eachLetter(
  show: Show,
  onLetter: (code: number, token: number, nth: number, along: number, advance: number) => void,
): number {
  const { content, operands, operator, font, size, letterSpace, wordSpace, stretch } = show;
  const step = font.step ?? 2;
  let along = 0;
  for (const [at, token] of operands.entries()) {
    if (token.kind === 'number' && operator === 'TJ')
      along -= (numberOf(content.bytes, token) / 1000) * size * stretch;
    if (!isString(token)) continue;
    const own = stringBytes(content.bytes, token);
    for (let nth = 0; nth * step < own.length; nth++) {
      const code =
        step === 1 ? (own[nth] ?? 0) : (own[nth * 2] ?? 0) * 256 + (own[nth * 2 + 1] ?? 0);
      const space = letterSpace + (step === 1 && code === 32 ? wordSpace : 0);
      const advance = ((font.widthOf(code) / 1000) * size + space) * stretch;
      onLetter(code, at, nth, along, advance);
      along += advance;
    }
  }
  return along;
}
const lengthOf = (show: Show): number => eachLetter(show, () => undefined);

export function glyphsOf(show: Show): Glyph[] {
  const glyphs: Glyph[] = [];
  const [a, b, c, d, e, f] = show.matrix;
  eachLetter(show, (code, token, nth, along, advance) =>
    glyphs.push({
      show,
      code,
      token,
      nth,
      along,
      advance,
      x: a * along + c * show.rise + e,
      y: b * along + d * show.rise + f,
    }),
  );
  return glyphs;
}

/** How many points one unit of the line is on the page, and which way it goes. */
export const directionOf = ({ matrix: [a, b] }: Show) => ({
  scale: Math.hypot(a, b),
  turn: Math.round((Math.atan2(b, a) * 180) / Math.PI),
});
