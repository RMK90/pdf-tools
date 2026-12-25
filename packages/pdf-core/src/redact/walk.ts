import type * as mupdf from 'mupdf';
import { nameOf, numberOf, readOperators, stringBytes } from './content.ts';
import { areaIn, IDENTITY, joined, type Area, type Six } from './shapes.ts';

type PDFObject = mupdf.PDFObject;

/** What the content of a page uses, also inside forms. Areas are in the units of the page. */
export interface Visitor {
  /** The bytes of a string, and the font they are shown in. */
  readonly onText?: (font: PDFObject, bytes: readonly number[]) => void;
  /** A picture or a form that is drawn, and where. */
  readonly onDraw?: (object: PDFObject, kind: 'picture' | 'form', area: Area) => void;
}

/** Forms can draw forms. Files that go round in circles exist. */
const DEEPEST = 12;
const UNIT: Area = [0, 0, 1, 1];

/** The content of a page, which can be in several pieces. */
export function contentOf(page: PDFObject): Uint8Array {
  const contents = page.get('Contents');
  if (contents.isStream()) return bytesOf(contents);
  const pieces: Uint8Array[] = [];
  if (contents.isArray())
    contents.forEach((piece) => {
      if (piece.isStream()) pieces.push(bytesOf(piece));
    });
  const all = new Uint8Array(pieces.reduce((sum, { length }) => sum + length + 1, 0)).fill(10);
  let at = 0;
  for (const piece of pieces) {
    all.set(piece, at);
    at += piece.length + 1;
  }
  return all;
}

export function bytesOf(stream: PDFObject): Uint8Array {
  const buffer = stream.readStream();
  try {
    return buffer.asUint8Array().slice();
  } finally {
    buffer.destroy();
  }
}

export function walkPage(page: PDFObject, visitor: Visitor): void {
  walk(contentOf(page), page.getInheritable('Resources'), IDENTITY, visitor, 0);
  for (const annotation of itemsOf(page.get('Annots')))
    for (const look of looksOf(annotation)) walkForm(look, page, IDENTITY, visitor, 0);
}

export function itemsOf(array: PDFObject): PDFObject[] {
  const items: PDFObject[] = [];
  if (array.isArray()) array.forEach((item) => items.push(item));
  return items;
}

export function entriesOf(dictionary: PDFObject): [string, PDFObject][] {
  const entries: [string, PDFObject][] = [];
  if (dictionary.isDictionary())
    dictionary.forEach((value, key) => entries.push([String(key), value]));
  return entries;
}

/** How a note or field looks: a form, or one for each state of it. */
export function looksOf(annotation: PDFObject): PDFObject[] {
  if (!annotation.isDictionary()) return [];
  return entriesOf(annotation.get('AP')).flatMap(([, look]) =>
    look.isStream()
      ? [look]
      : entriesOf(look).flatMap(([, state]) => (state.isStream() ? [state] : [])),
  );
}

function walkForm(
  form: PDFObject,
  parent: PDFObject,
  matrix: Six,
  visitor: Visitor,
  depth: number,
): void {
  if (depth > DEEPEST) return;
  const own = form.get('Resources');
  const resources = own.isDictionary() ? own : parent;
  walk(bytesOf(form), resources, joined(sixOf(form.get('Matrix')), matrix), visitor, depth);
}

const sixOf = (value: PDFObject): Six => {
  if (!value.isArray()) return IDENTITY;
  const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = itemsOf(value).map(numeric);
  return [a, b, c, d, e, f];
};
const numeric = (value: PDFObject) => (value.isNumber() ? value.asNumber() : 0);

function walk(
  content: Uint8Array,
  resources: PDFObject,
  start: Six,
  visitor: Visitor,
  depth: number,
): void {
  interface State {
    readonly matrix: Six;
    readonly font: PDFObject | undefined;
  }
  const saved: State[] = [];
  let state: State = { matrix: start, font: undefined };
  const inResources = (kind: string, name: string) =>
    resources.isDictionary() ? resources.get(kind, name) : undefined;
  readOperators(content, (operator, operands) => {
    const [first] = operands;
    switch (operator) {
      case 'q':
        saved.push(state);
        return;
      case 'Q':
        state = saved.pop() ?? state;
        return;
      case 'cm': {
        const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = operands.map((token) =>
          numberOf(content, token),
        );
        state = { ...state, matrix: joined([a, b, c, d, e, f], state.matrix) };
        return;
      }
      case 'Tf': {
        if (visitor.onText === undefined || first?.kind !== 'name') return;
        const font = inResources('Font', nameOf(content, first));
        state = { ...state, font: font?.isDictionary() === true ? font : undefined };
        return;
      }
      case 'gs': {
        if (visitor.onText === undefined || first?.kind !== 'name') return;
        const set = inResources('ExtGState', nameOf(content, first));
        const font = set?.isDictionary() === true ? set.get('Font', 0) : undefined;
        if (font?.isDictionary() === true) state = { ...state, font };
        return;
      }
      case 'Tj':
      case 'TJ':
      case "'":
      case '"':
        if (visitor.onText === undefined || state.font === undefined) return;
        for (const token of operands)
          if (token.kind === 'string' || token.kind === 'hex')
            visitor.onText(state.font, stringBytes(content, token));
        return;
      case 'Do': {
        if (first?.kind !== 'name') return;
        const object = inResources('XObject', nameOf(content, first));
        if (object?.isStream() !== true) return;
        const kind = object.get('Subtype').toString();
        if (kind === '/Image') visitor.onDraw?.(object, 'picture', areaIn(UNIT, state.matrix));
        if (kind !== '/Form') return;
        const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = itemsOf(object.get('BBox')).map(numeric);
        const box: Area = [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
        const inPage = joined(sixOf(object.get('Matrix')), state.matrix);
        visitor.onDraw?.(object, 'form', areaIn(box, inPage));
        walkForm(object, resources, state.matrix, visitor, depth + 1);
      }
    }
  });
}
