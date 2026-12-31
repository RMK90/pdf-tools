import * as mupdf from 'mupdf';
import {
  edited,
  latin,
  nameOf,
  readOperators,
  type Edit,
} from '../../../packages/pdf-core/src/redact/content.ts';
import { bytesOf, itemsOf } from '../../../packages/pdf-core/src/redact/walk.ts';
import { writeTable } from '../../../packages/pdf-core/src/repair-arabic/table.ts';
import type { TextFonts } from '../../../packages/pdf-core/src/text/fonts.ts';
import { FontSheet } from '../../../packages/pdf-core/src/text/font-sheet.ts';
import { shapeText } from '../../../packages/pdf-core/src/text/shape.ts';
import { formsOf, isArabicWord } from './alphabets.ts';
import { alignmentOf, fit } from './fit.ts';
import type { Fonts, PageFont } from '../../../packages/pdf-core/src/lines/font.ts';
import { neighboursOf, type PageLine, type PageWord } from './page-words.ts';
import { letterOfSignName } from '../../../packages/pdf-core/src/lines/sign-names.ts';
import { glyphsOf, type Show } from '../../../packages/pdf-core/src/lines/walk.ts';
import { showText, type Named, type Written } from '../../../packages/pdf-core/src/lines/write.ts';

type PDFObject = mupdf.PDFObject;

/**
 * Changes one word of a page: a trial for docs/studies/edit-text.md, not a tool. The old letters are taken
 * out of the content of the page, the new ones are written in their place, and the rest of the line moves.
 */

/** Which letters the new word is written with. */
export type Route =
  /** The font of the word, with numbers it has. */
  | 'own font'
  /** The same program, with a new list of numbers, for letters that the file has and never uses. */
  | 'own program'
  /** Another part of the same font, from elsewhere in the file. */
  | 'same name'
  /** Noto Sans or Vazirmatn. */
  | 'our font';

export type Refusal =
  'does not fit' | 'in a shared form' | 'cannot be written' | 'label not reachable';

export interface Changed {
  readonly route: Route;
  readonly fitted: 'moved' | 'spread' | 'as wide';
  readonly alignment: string;
  /** What changes the page: along and across the line, in points. */
  readonly from: number;
  readonly to: number;
  /** By how much the word got wider, in points. */
  readonly by: number;
  readonly label: boolean;
}

export interface Order {
  readonly document: mupdf.PDFDocument;
  readonly page: PDFObject;
  readonly lines: readonly PageLine[];
  readonly word: PageWord;
  readonly to: string;
  readonly fonts: Fonts;
  readonly learned: ReadonlyMap<PageFont, ReadonlyMap<string, number>>;
  readonly ours: TextFonts;
  /** Forms that more than one place draws. */
  readonly sharedForms: ReadonlySet<number>;
  /** Only this one is tried, for the pictures of the study. */
  readonly route?: Route;
}

/** The letters of the new word, from the left, in the units of the text. */
interface NewWord {
  readonly route: Route;
  readonly letters: readonly (Omit<Written, 'at'> & { readonly at: number })[];
  readonly width: number;
  /** A font that the page does not name yet. */
  readonly added?: { readonly name: string; readonly font: PDFObject };
  readonly finish?: () => void;
}

export function changeWord(order: Order): Changed | Refusal {
  const { word, lines } = order;
  // A text that is drawn twice changes in both drawings.
  const twins = lines
    .filter(({ layer, turn }) => layer !== word.line.layer && turn === word.line.turn)
    .flatMap(({ words }) => words)
    .filter(
      (other) =>
        other.text === word.text &&
        Math.abs(other.from - word.from) < word.line.size * 0.15 &&
        Math.abs(other.line.across - word.line.across) < word.line.size * 0.15,
    );
  const all = [word, ...twins];
  if (
    all.some(({ letters }) =>
      letters.some(({ glyph }) => order.sharedForms.has(formOf(glyph.show))),
    )
  )
    return 'in a shared form';
  const edits = new Map<number, Edit[]>();
  const added: NewWord[] = [];
  let changed: Changed | undefined;
  for (const one of all) {
    const made = changeOne({ ...order, word: one }, edits);
    if (typeof made === 'string') return made;
    added.push(made.made);
    changed ??= made.changed;
  }
  if (changed === undefined) return 'cannot be written';
  for (const [form, own] of edits) writeContent(order, form, own);
  for (const { added: font, finish } of added) {
    finish?.();
    if (font === undefined) continue;
    for (const form of edits.keys()) addFont(order, form, font.name, font.font);
  }
  return changed;
}

const formOf = (show: Show) => show.content.form;

function changeOne(
  order: Order,
  edits: Map<number, Edit[]>,
): { readonly changed: Changed; readonly made: NewWord } | Refusal {
  const { word, lines } = order;
  const { line } = word;
  const first = word.letters.reduce((one, other) =>
    other.glyph.show.start < one.glyph.show.start ? other : one,
  ).glyph.show;
  const scale = Math.hypot(first.matrix[0], first.matrix[1]);
  const made = newWordFor(order, first);
  if (made === undefined) return 'cannot be written';
  const width = made.width * scale;
  const by = width - (word.to - word.from);
  const alignment = alignmentOf(line, neighboursOf(line, lines), line.size);
  const isSame = Math.abs(by) < 0.02;
  const fitted = isSame
    ? { kind: 'as wide' as const, shifts: line.words.map(() => 0) }
    : fit({ words: line.words, at: word.nth, by, alignment, size: line.size });
  if (fitted === undefined) return 'does not fit';
  const toRight = line.isRtl ? -1 : 1;
  const shiftAt = (place: number) => {
    // A space goes with the word before it.
    let nth = 0;
    for (const [at, own] of line.words.entries()) if (own.from <= place + 0.01) nth = at;
    return (fitted.shifts[nth] ?? 0) * toRight;
  };
  const going = new Set(word.letters.map(({ glyph }) => glyph));
  const shiftOf = new Map(
    line.letters.map((letter) => [
      placeOf(letter.glyph),
      shiftAt(line.isRtl ? -letter.right : letter.left),
    ]),
  );
  const gone = new Set([...going].map(placeOf));
  const shift = (fitted.shifts[word.nth] ?? 0) * toRight;
  const left = line.isRtl ? -word.from + shift - width : word.from + shift;

  const shows = new Set(
    line.letters
      .filter(({ glyph }) => gone.has(placeOf(glyph)) || (shiftOf.get(placeOf(glyph)) ?? 0) !== 0)
      .map(({ glyph }) => glyph.show),
  );
  let hasLabel = false;
  for (const show of shows) {
    const own: Named = { name: fontNameAt(show), size: show.size, step: show.font.step ?? 1 };
    const unit = Math.hypot(show.matrix[0], show.matrix[1]);
    const [ux, uy] = [show.matrix[0] / unit, show.matrix[1] / unit];
    const start = show.matrix[4] * ux + show.matrix[5] * uy;
    const letters: Written[] = [];
    let end = 0;
    let isWritten = show !== first;
    for (const glyph of glyphsOf(show)) {
      end = glyph.along + glyph.advance;
      if (gone.has(placeOf(glyph))) {
        if (!isWritten)
          for (const letter of made.letters)
            letters.push({
              ...letter,
              font: letter.font.name === '' ? own : letter.font,
              at: (left - start) / unit + letter.at,
            });
        isWritten = true;
        continue;
      }
      const by = (shiftOf.get(placeOf(glyph)) ?? 0) / unit;
      letters.push({ code: glyph.code, at: glyph.along + by, advance: glyph.advance, font: own });
    }
    // A gap after the last letter counts too.
    const list = edits.get(formOf(show)) ?? [];
    edits.set(formOf(show), list);
    if (list.some(({ start: at }) => at === show.start)) continue;
    list.push({
      start: show.start,
      end: show.end,
      text: ` ${before(show)}${showText(letters, own, show.stretch, endOf(show, end))} `,
    });
    if (show.marks.isLabelled && [...going].some((glyph) => glyph.show === show)) {
      hasLabel = true;
      const label = labelAround(show);
      if (label === undefined) return 'label not reachable';
      if (!list.some(({ start: at }) => at === label.start)) list.push(label);
    }
  }
  return {
    made,
    changed: {
      route: made.route,
      fitted: fitted.kind,
      alignment: alignment.kind,
      // Whichever way the line went.
      from: Math.min(...line.letters.map((one) => one.left)) - Math.abs(by),
      to: Math.max(...line.letters.map((one) => one.right)) + Math.abs(by),
      by,
      label: hasLabel,
    },
  };
}

const placeOf = ({ show, token, nth }: { show: Show; token: number; nth: number }) =>
  `${String(show.content.form)} ${String(show.start)} ${String(token)} ${String(nth)}`;

/** Numbers behind the last string move what follows, too. */
function endOf(show: Show, end: number): number {
  const { content, operands, operator, size, stretch } = show;
  if (operator !== 'TJ') return end;
  let last = 0;
  for (const token of operands) {
    if (token.kind === 'string' || token.kind === 'hex') last = 0;
    if (token.kind === 'number') last += Number(latin(content.bytes, token.start, token.end));
  }
  return end - (last / 1000) * size * stretch;
}

function before({ operator, operands, content: { bytes } }: Show): string {
  if (operator === "'") return 'T* ';
  if (operator !== '"') return '';
  const [word, letter] = operands.map(({ start, end }) => latin(bytes, start, end));
  return `${word ?? '0'} Tw ${letter ?? '0'} Tc T* `;
}

/** The name under which the page chose the font of an instruction. */
function fontNameAt({ content, start: until }: Show): string {
  const saved: string[] = [];
  let name = '';
  readOperators(content.bytes, (operator, [first], start) => {
    if (start >= until) return;
    if (operator === 'q') saved.push(name);
    if (operator === 'Q') name = saved.pop() ?? name;
    if (operator === 'Tf' && first?.kind === 'name')
      name = latin(content.bytes, first.start + 1, first.end);
  });
  return name;
}

/** Takes out what is copied instead of the letters. */
function labelAround({ content: { bytes }, start: until }: Show): Edit | undefined {
  const open: (Edit | undefined)[] = [];
  let found: Edit | undefined;
  let isDone = false;
  readOperators(bytes, (operator, operands, start) => {
    if (isDone) return;
    if (start >= until) {
      isDone = true;
      found = open.findLast((edit) => edit !== undefined);
      return;
    }
    if (operator === 'BMC') open.push(undefined);
    if (operator === 'EMC') open.pop();
    if (operator !== 'BDC') return;
    const at = operands.findIndex(
      (token) => token.kind === 'name' && nameOf(bytes, token) === 'ActualText',
    );
    const [key, value] = [operands[at], operands[at + 1]];
    open.push(
      at > 0 && key !== undefined && value !== undefined
        ? { start: key.start, end: value.end, text: ' ' }
        : undefined,
    );
  });
  return found;
}

// The letters

function newWordFor(order: Order, show: Show): NewWord | undefined {
  const { route } = order;
  const ways: (readonly [Route, () => NewWord | undefined])[] = [
    ['own font', () => inFont(order, show, show.font, 'own font')],
    ['own program', () => inProgram(order, show)],
    ['same name', () => inSibling(order, show)],
    ['our font', () => inOurs(order, show)],
  ];
  for (const [name, make] of ways) {
    if (route !== undefined && route !== name) continue;
    const made = make();
    if (made !== undefined) return made;
  }
  return undefined;
}

/** The numbers of a font for a word, from the left to the right. */
function codesFor(order: Order, font: PageFont): number[] | undefined {
  const { to, lines, learned } = order;
  const isArabic = isArabicWord(to);
  const shapes = isArabic ? formsOf(to).toReversed() : Array.from(to);
  // Of several numbers for a letter, the one that the page uses most: the others can be small capitals.
  const used = new Map<string, Map<number, number>>();
  if (!isArabic)
    for (const { letter, glyph } of lines.flatMap(({ letters }) => letters)) {
      if (letter === undefined || glyph.show.font !== font || !font.agrees(glyph.code, letter))
        continue;
      const own = used.get(letter) ?? new Map<number, number>();
      own.set(glyph.code, (own.get(glyph.code) ?? 0) + 1);
      used.set(letter, own);
    }
  const codes = shapes.map((shape) => {
    const [most] = [...(used.get(shape) ?? [])].sort(([, a], [, b]) => b - a);
    return most?.[0] ?? learned.get(font)?.get(shape) ?? font.typed.get(shape);
  });
  return codes.some((code) => code === undefined) ? undefined : (codes as number[]);
}

function inFont(
  order: Order,
  show: Show,
  font: PageFont,
  route: Route,
  named: Named = { name: '', size: show.size, step: font.step ?? 1 },
): NewWord | undefined {
  const codes = codesFor(order, font);
  if (codes === undefined) return undefined;
  const { letters, width } = inRow(codes, (code) => font.widthOf(code), show, named);
  return { route, letters: inOrder(letters, order), width };
}

function inRow(
  codes: readonly number[],
  widthOf: (code: number, nth: number) => number,
  { letterSpace, stretch }: Show,
  font: Named,
) {
  let at = 0;
  const letters = codes.map((code, nth) => {
    const advance = ((widthOf(code, nth) / 1000) * font.size + letterSpace) * stretch;
    const letter = { code, at, advance, font };
    at += advance;
    return letter;
  });
  return { letters, width: at };
}

/** In the order in which the file writes its letters, since some readers go by it. */
function inOrder<T>(letters: T[], { word }: Order): T[] {
  if (!word.letters.some(({ letter }) => isArabicWord(letter ?? ''))) return letters;
  const places = word.letters.map(
    ({ glyph }) => [glyph.show.start, glyph.token, glyph.nth] as const,
  );
  const [one, other] = [places[0], places.at(-1)];
  if (one === undefined || other === undefined) return letters;
  const by = one.map((value, at) => value - (other[at] ?? 0)).find((value) => value !== 0) ?? 0;
  return by > 0 ? letters.toReversed() : letters;
}

function inSibling(order: Order, show: Show): NewWord | undefined {
  for (const font of order.fonts.values()) {
    if (font === show.font || font.name !== show.font.name || font.kind !== show.font.kind)
      continue;
    if (font.kind === 'drawings' || font.object.asIndirect() === 0) continue;
    const name = `Same${String(font.object.asIndirect())}`;
    const named = { name, size: show.size, step: font.step ?? 1 };
    const made = inFont(order, show, font, 'same name', named);
    if (made !== undefined) return { ...made, added: { name, font: font.object } };
  }
  return undefined;
}

let nthFont = 0;
/** A new list of numbers for the program that is in the file. */
function inProgram(order: Order, show: Show): NewWord | undefined {
  const { font } = show;
  const { document, to } = order;
  const shapes = isArabicWord(to) ? formsOf(to).toReversed() : Array.from(to);
  const { program } = font;
  if (program === undefined || isArabicWord(to)) return undefined;
  const signs = shapes.map((letter) =>
    program.signs.find(({ isDrawn, letters }) => isDrawn && letters.has(letter)),
  );
  if (signs.some((sign) => sign === undefined)) return undefined;
  const inner = itemsOf(font.object.get('DescendantFonts'))[0];
  const descriptor = (inner ?? font.object).get('FontDescriptor');
  const file = ['FontFile', 'FontFile2', 'FontFile3']
    .map((key) => descriptor.get(key))
    .find((one) => one.isStream());
  if (file === undefined) return undefined;
  const own = new mupdf.Font(`trial${String(nthFont++)}`, bytesOf(file));
  const widths = shapes.map((letter, at) => {
    const id = program.kind === 'type1' ? own.encodeCharacter(letter) : (signs[at]?.id ?? 0);
    return own.advanceGlyph(id) * 1000;
  });
  const name = `New${String(nthFont)}`;
  const base = font.object.get('BaseFont').asName();
  const table = (codes: readonly (readonly [number, string])[], step: 1 | 2) =>
    document.addStream(writeTable(new Map(codes), step), {});
  let object: PDFObject;
  let codes: number[];
  let step: 1 | 2;
  if (program.kind === 'truetype') {
    codes = signs.map((sign) => sign?.id ?? 0);
    step = 2;
    object = document.addObject({
      Type: 'Font',
      Subtype: 'Type0',
      BaseFont: base,
      Encoding: 'Identity-H',
      DescendantFonts: [
        document.addObject({
          Type: 'Font',
          Subtype: 'CIDFontType2',
          BaseFont: base,
          CIDSystemInfo: {
            Registry: document.newString('Adobe'),
            Ordering: document.newString('Identity'),
            Supplement: 0,
          },
          FontDescriptor: descriptor,
          CIDToGIDMap: 'Identity',
          W: codes.flatMap((code, at) => [code, [widths[at] ?? 0]]),
        }),
      ],
      ToUnicode: table(
        codes.map((code, at) => [code, shapes[at] ?? '']),
        2,
      ),
    });
  } else {
    if (signs.some((sign) => letterOfSignName(sign?.name ?? '') === undefined)) return undefined;
    codes = shapes.map((_, at) => at + 1);
    step = 1;
    object = document.addObject({
      Type: 'Font',
      Subtype: 'Type1',
      BaseFont: base,
      FirstChar: 1,
      LastChar: codes.length,
      Widths: widths,
      FontDescriptor: descriptor,
      Encoding: { Type: 'Encoding', Differences: [1, ...signs.map((sign) => sign?.name ?? '')] },
      ToUnicode: table(
        codes.map((code, at) => [code, shapes[at] ?? '']),
        1,
      ),
    });
  }
  const named = { name, size: show.size, step };
  const { letters, width } = inRow(codes, (_, nth) => widths[nth] ?? 0, show, named);
  return { route: 'own program', letters, width, added: { name, font: object } };
}

/** The new word in our font, as large as it has to be so that the old word would be as wide as it was. */
function inOurs(order: Order, show: Show): NewWord | undefined {
  const { document, ours, to, word } = order;
  const bold = show.font.isBold;
  const isArabic = isArabicWord(to);
  const shaped = (text: string, size: number) => {
    try {
      return shapeText(ours, text, {
        size,
        direction: isArabic ? 'rtl' : 'ltr',
        align: 'start',
        bold,
      });
    } catch {
      return undefined;
    }
  };
  const isKnown = !word.text.includes('\uFFFD') && isArabicWord(word.text) === isArabic;
  const old = isKnown ? shaped(word.text, show.size) : undefined;
  const scale = Math.hypot(show.matrix[0], show.matrix[1]);
  const was = (word.to - word.from) / scale / show.stretch;
  const size = show.size * Math.min(1.12, Math.max(0.82, old === undefined ? 1 : was / old.width));
  const text = shaped(to, size);
  if (text === undefined) return undefined;
  if (new Set(text.glyphs.map(({ y }) => y.toFixed(2))).size > 1) return undefined;
  const sheet = new FontSheet(document, ours);
  const drawn = sheet.draw(text, size);
  const codes = [...drawn.matchAll(/<([0-9a-f]{4})>/g)].map(([, code = '0']) =>
    Number.parseInt(code, 16),
  );
  const [key] = keysOf(sheet.dictionary());
  if (
    codes.length !== text.glyphs.length ||
    key === undefined ||
    keysOf(sheet.dictionary()).length > 1
  )
    return undefined;
  const reference = sheet.dictionary().get(key);
  const name = `Ours${String(nthFont++)}`;
  const named = { name, size, step: 2 as const };
  return {
    route: 'our font',
    width: text.width * show.stretch,
    added: { name, font: reference },
    finish() {
      sheet.finish();
    },
    letters: inOrder(
      text.glyphs
        .map(({ font, glyph, x }, at) => ({
          code: codes[at] ?? 0,
          at: x * show.stretch,
          advance:
            ((ours[font]?.font.advanceGlyph(glyph) ?? 0) * size + show.letterSpace) * show.stretch,
          font: named,
        }))
        .sort((a, b) => a.at - b.at),
      order,
    ),
  };
}

const keysOf = (dictionary: PDFObject): string[] => {
  const keys: string[] = [];
  dictionary.forEach((_, key) => keys.push(String(key)));
  return keys;
};

// The file

function writeContent(
  { document, page, lines }: Order,
  form: number,
  edits: readonly Edit[],
): void {
  const content = lines
    .flatMap(({ letters }) => letters)
    .find(({ glyph }) => glyph.show.content.form === form)?.glyph.show.content;
  if (content === undefined) return;
  const bytes = edited(
    content.bytes,
    edits.toSorted((a, b) => a.start - b.start),
  );
  if (form === 0) page.put('Contents', document.addStream(bytes, {}));
  else document.newIndirect(form).writeStream(bytes);
}

/** The lists of fonts can be shared with other pages, so this page gets its own. */
function addFont({ document, page }: Order, form: number, name: string, font: PDFObject): void {
  const holder = form === 0 ? page : document.newIndirect(form);
  const old = form === 0 ? page.getInheritable('Resources') : holder.get('Resources');
  const copy = (from: PDFObject) => {
    const to = document.newDictionary();
    if (from.isDictionary())
      from.forEach((value, key) => {
        to.put(String(key), value);
      });
    return to;
  };
  const resources = copy(old);
  const fonts = copy(old.isDictionary() ? old.get('Font') : old);
  fonts.put(name, font);
  resources.put('Font', fonts);
  holder.put('Resources', resources);
}
