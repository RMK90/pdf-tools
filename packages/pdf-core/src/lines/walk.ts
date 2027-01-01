import type * as mupdf from 'mupdf';
import {
  latin,
  nameOf,
  numberOf,
  readOperators,
  stringBytes,
  type Token,
} from '../redact/content.ts';
import { areaIn, IDENTITY, joined, type Area, type Six } from '../redact/shapes.ts';
import { bytesOf, contentOf, itemsOf } from '../redact/walk.ts';
import type { Fonts, PageFont } from './font.ts';

type PDFObject = mupdf.PDFObject;

/** A piece of content: the page itself, or a form that it draws. */
export interface Content {
  readonly bytes: Uint8Array;
  /** The object of the form, or 0 for the page. */
  readonly form: number;
  readonly resources: PDFObject;
  /** Which instruction draws the form. Each time that it is drawn is a piece of its own. */
  readonly drawnBy?: {
    readonly content: Content;
    readonly name: Token;
    readonly object: PDFObject;
  };
}

/**
 * Something thin or filled that a page paints, as rules under words are: an upright rectangle, or a straight
 * stroke from one point to another.
 */
export interface Shape {
  readonly content: Content;
  readonly kind: 'rectangle' | 'stroke';
  /** The numbers that say where it is: x, y, width and height, or two points. */
  readonly numbers: readonly Token[];
  readonly matrix: Six;
}

/** What stands around a text: "MCID" for screen readers, "ActualText" for what is copied. */
export interface Marks {
  readonly isTagged: boolean;
  readonly isLabelled: boolean;
  /** Where the labels stand in the content, to be taken out with a text that they no longer say. */
  readonly labels: readonly Label[];
  /** One of them stands in a list of the page instead, which other texts may use too. */
  readonly hasFarLabel: boolean;
}
export interface Label {
  readonly content: Content;
  readonly start: number;
  readonly end: number;
}

/** One instruction that shows text, with all that decides where its letters stand. */
export interface Show {
  readonly content: Content;
  readonly operator: string;
  readonly operands: readonly Token[];
  readonly start: number;
  readonly end: number;
  readonly font: PageFont;
  /** As the content writes it, without the stroke before it. */
  readonly fontName: string;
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
  /** Outside of this nothing is seen, in the units of the page. Undefined where there is no limit. */
  readonly clip: Area | undefined;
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

const DEEPEST = 12;

interface State {
  ctm: Six;
  font: PageFont | undefined;
  fontName: string;
  size: number;
  letterSpace: number;
  wordSpace: number;
  stretch: number;
  leading: number;
  rise: number;
  mode: number;
  clip: Area | undefined;
}

export interface Walk {
  readonly fonts: Fonts;
  readonly onShow: (show: Show) => void;
  /** A form that is drawn. */
  readonly onForm?: (form: number) => void;
  readonly onShape?: (shape: Shape) => void;
}

export function walkText(page: PDFObject, walk: Walk): void {
  const resources = page.getInheritable('Resources');
  walkContent(
    { bytes: contentOf(page), form: 0, resources },
    IDENTITY,
    walk,
    0,
    UNMARKED,
    undefined,
  );
}
const UNMARKED: Marks = {
  isTagged: false,
  isLabelled: false,
  labels: [],
  hasFarLabel: false,
};

function walkContent(
  content: Content,
  start: Six,
  walk: Walk,
  depth: number,
  around: Marks,
  clip: Area | undefined,
): void {
  const { bytes, resources } = content;
  const saved: State[] = [];
  let state: State = {
    ctm: start,
    font: undefined,
    fontName: '',
    size: 0,
    letterSpace: 0,
    wordSpace: 0,
    stretch: 1,
    leading: 0,
    rise: 0,
    mode: 0,
    clip,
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
        known.set(name, walk.fonts.get(font, key));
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
      fontName: state.fontName,
      size: state.size,
      letterSpace: state.letterSpace,
      wordSpace: state.wordSpace,
      stretch: state.stretch,
      rise: state.rise,
      mode: state.mode,
      matrix: joined(text, state.ctm),
      marks: marks.at(-1) ?? UNMARKED,
      clip: state.clip,
    };
    walk.onShow(own);
    text = joined([1, 0, 0, 1, lengthOf(own), 0], text);
  };
  /** The path that is being made: its corners on the page, and what of it can be a rule. */
  let points: (readonly [number, number])[] = [];
  let shapes: Shape[] = [];
  let begun: readonly Token[] | undefined;
  let isLimit = false;
  const endPath = (paints: boolean) => {
    if (isLimit) state.clip = within(state.clip, areaAround(points));
    if (paints) for (const shape of shapes) walk.onShape?.(shape);
    [points, shapes, begun, isLimit] = [[], [], undefined, false];
  };
  const addPoints = (area: Area) => {
    const [x0, y0, x1, y1] = areaIn(area, state.ctm);
    points.push([x0, y0], [x1, y1]);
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
        state.fontName = latin(bytes, first.start + 1, first.end);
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
      case 're': {
        const [x, y, width, height] = [number(0), number(1), number(2), number(3)];
        addPoints([x, y, x + width, y + height]);
        shapes.push({ content, kind: 'rectangle', numbers: operands, matrix: state.ctm });
        return;
      }
      case 'm':
        addPoints([number(0), number(1), number(0), number(1)]);
        begun = operands;
        return;
      case 'l':
        addPoints([number(0), number(1), number(0), number(1)]);
        if (begun !== undefined)
          shapes.push({
            ...{ content, kind: 'stroke', matrix: state.ctm },
            numbers: [...begun, ...operands],
          });
        // A line with a corner is no rule.
        else shapes = shapes.filter(({ kind }) => kind !== 'stroke');
        begun = undefined;
        return;
      case 'c':
      case 'v':
      case 'y':
        for (let at = 0; at + 1 < operands.length; at += 2)
          addPoints([number(at), number(at + 1), number(at), number(at + 1)]);
        shapes = [];
        begun = undefined;
        return;
      case 'W':
      case 'W*':
        isLimit = true;
        return;
      case 'n':
        endPath(false);
        return;
      case 'f':
      case 'F':
      case 'f*':
      case 'S':
      case 's':
      case 'B':
      case 'B*':
      case 'b':
      case 'b*':
        endPath(true);
        return;
      case 'Do': {
        if (first?.kind !== 'name' || !resources.isDictionary() || depth >= DEEPEST) return;
        const form = resources.get('XObject', nameOf(bytes, first));
        if (!form.isStream() || form.get('Subtype').toString() !== '/Form') return;
        walk.onForm?.(form.asIndirect());
        const matrix = itemsOf(form.get('Matrix')).map((one) => one.asNumber());
        const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = matrix;
        const own = form.get('Resources');
        const inPage = joined([a, b, c, d, e, f], state.ctm);
        const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = itemsOf(form.get('BBox')).map((one) =>
          one.isNumber() ? one.asNumber() : 0,
        );
        walkContent(
          {
            bytes: bytesOf(form),
            form: form.asIndirect(),
            resources: own.isDictionary() ? own : resources,
            drawnBy: { content, name: first, object: form },
          },
          inPage,
          walk,
          depth + 1,
          marks.at(-1) ?? UNMARKED,
          within(state.clip, areaIn([x0, y0, x1, y1], inPage)),
        );
      }
    }
  });
}

const areaAround = (points: readonly (readonly [number, number])[]): Area => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return points.length === 0
    ? [0, 0, 0, 0]
    : [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
const within = (one: Area | undefined, other: Area): Area =>
  one === undefined
    ? other
    : [
        Math.max(one[0], other[0]),
        Math.max(one[1], other[1]),
        Math.min(one[2], other[2]),
        Math.min(one[3], other[3]),
      ];

function marksOf(content: Content, operands: readonly Token[], last: Marks): Marks {
  const { bytes, resources } = content;
  const names = operands.filter(({ kind }) => kind === 'name').map((one) => nameOf(bytes, one));
  const list =
    names.length === 2 && operands.length === 2 && resources.isDictionary()
      ? resources.get('Properties', names[1] ?? '')
      : undefined;
  const has = (key: string) =>
    names.slice(1).includes(key) || (list?.isDictionary() === true && !list.get(key).isNull());
  const at = operands.findIndex(
    (token) => token.kind === 'name' && nameOf(bytes, token) === 'ActualText',
  );
  const [key, value] = [operands[at], operands[at + 1]];
  const label: Label | undefined =
    at > 0 && key !== undefined && value !== undefined
      ? { content, start: key.start, end: value.end }
      : undefined;
  return {
    isTagged: last.isTagged || has('MCID'),
    isLabelled: last.isLabelled || has('ActualText'),
    labels: label === undefined ? last.labels : [...last.labels, label],
    hasFarLabel: last.hasFarLabel || (label === undefined && has('ActualText')),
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
